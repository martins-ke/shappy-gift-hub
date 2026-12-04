import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

import { categoryApi } from '../../api/categoryApi';
import { productApi } from '../../api/productApi';
import { normalizeSizeOptions } from '../../store/cartStore';
import { useCart } from '../../store/useCart';
import useScrollReveal from '../../hooks/useScrollReveal';

import styles from './Home.module.css';

const PAGE_SIZE = 12;
const SEARCH_DEBOUNCE = 350;
const HERO_INTERVAL = 4500;

const HERO_SLIDES = [
  {
    id: 'love-and-flowers',
    image:
      'https://images.unsplash.com/photo-1739292774705-c80294e444be?auto=format&fit=crop&fm=jpg&q=85&w=1800',
    imageAlt: 'An African man surprising a smiling woman with a bouquet of roses',
    imagePosition: 'center center',
    label: 'LOVE & ROMANCE',
    heading: 'Gift your loved ones',
    highlight: 'with happiness',
    description: 'Beautiful flowers. Thoughtful surprises. Moments worth remembering.',
  },
  {
    id: 'family-surprises',
    image:
      'https://images.pexels.com/photos/9705936/pexels-photo-9705936.jpeg?auto=compress&cs=tinysrgb&w=1800',
    imageAlt: 'An African family sharing a gift during a joyful celebration',
    imagePosition: 'center center',
    label: 'FAMILY SURPRISES',
    heading: 'Make their day',
    highlight: 'unforgettable',
    description: 'Bring everyone together with a gift that feels like home.',
  },
  {
    id: 'little-surprises',
    image:
      'https://images.pexels.com/photos/5727926/pexels-photo-5727926.jpeg?auto=compress&cs=tinysrgb&w=1800',
    imageAlt: 'A thoughtful wrapped gift being handed to a loved one',
    imagePosition: 'center center',
    label: 'LITTLE SURPRISES',
    heading: 'Surprise them',
    highlight: 'just because',
    description: 'You do not need a special occasion to make someone smile.',
  },
];

function formatKes(value) {
  return new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function getCategoryName(product) {
  if (typeof product.category === 'string') {
    return product.category;
  }

  return product.category?.name || product.categoryName || '';
}

function getStockQuantity(product) {
  if (
    product.stockQuantity === null ||
    product.stockQuantity === undefined ||
    product.stockQuantity === ''
  ) {
    return null;
  }

  const stock = Number(product.stockQuantity);

  return Number.isFinite(stock) ? Math.max(0, stock) : 0;
}

function GiftMark() {
  return (
    <svg
      className={styles.giftMark}
      viewBox="0 0 120 104"
      fill="none"
      role="img"
      aria-label="Shappy Gift Hub gift mark"
    >
      <path
        d="M60 30C43 8 22 13 28 27C34 39 49 37 60 30Z"
        fill="#F51378"
      />
      <path
        d="M60 30C77 8 98 13 92 27C86 39 71 37 60 30Z"
        fill="#10B8D7"
      />
      <path d="M60 29V88" stroke="#FF9A20" strokeWidth="8" strokeLinecap="round" />
      <path d="M23 39H97V88H23V39Z" fill="#F51378" />
      <path d="M23 53H97" stroke="#FF8BB9" strokeWidth="7" />
      <path d="M53 39H67V88H53V39Z" fill="#FF9A20" />
      <path d="M15 35H105V48H15V35Z" fill="#10B8D7" />
      <path d="M60 88C47 98 31 98 22 91" stroke="#FF9A20" strokeWidth="5" strokeLinecap="round" />
      <path d="M60 88C73 98 89 98 98 91" stroke="#FF9A20" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

function HeroCarousel({ prefersReducedMotion }) {
  const [activeSlide, setActiveSlide] = useState(0);
  const currentSlide = HERO_SLIDES[activeSlide];

  useEffect(() => {
    HERO_SLIDES.forEach((slide) => {
      const image = new window.Image();
      image.src = slide.image;
    });
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) return undefined;

    const timer = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % HERO_SLIDES.length);
    }, HERO_INTERVAL);

    return () => window.clearInterval(timer);
  }, [prefersReducedMotion]);

  const showPrevious = () => {
    setActiveSlide((current) =>
      current === 0 ? HERO_SLIDES.length - 1 : current - 1
    );
  };

  const showNext = () => {
    setActiveSlide((current) => (current + 1) % HERO_SLIDES.length);
  };

  return (
    <section
      className={styles.heroCarousel}
      aria-label="Shappy Gift Hub gifting highlights"
      aria-roledescription="carousel"
    >
      <AnimatePresence initial={false} mode="sync">
        <motion.article
          key={currentSlide.id}
          className={styles.heroSlide}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: prefersReducedMotion ? 0 : 1.15, ease: [0.22, 1, 0.36, 1] }}
          aria-roledescription="slide"
          aria-label={`${activeSlide + 1} of ${HERO_SLIDES.length}: ${currentSlide.label}`}
        >
          <motion.img
            className={styles.heroSlideImage}
            src={currentSlide.image}
            alt={currentSlide.imageAlt}
            style={{ objectPosition: currentSlide.imagePosition }}
            initial={prefersReducedMotion ? false : { scale: 1.1 }}
            animate={{ scale: 1.025 }}
            exit={prefersReducedMotion ? { scale: 1 } : { scale: 1.07 }}
            transition={{
              duration: prefersReducedMotion ? 0 : 3.8,
              ease: 'linear',
            }}
            fetchPriority={activeSlide === 0 ? 'high' : 'auto'}
          />

          <div className={styles.heroSlideShade} />

          <motion.div
            className={styles.heroSlideContent}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
            transition={{
              duration: prefersReducedMotion ? 0 : 0.8,
              delay: prefersReducedMotion ? 0 : 0.12,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <span className={styles.slideEyebrow}>
              <span className={styles.slideEyebrowDot} />
              {currentSlide.label}
            </span>

            <h2 className={styles.slideHeading}>
              {currentSlide.heading}
              <span>{currentSlide.highlight}</span>
            </h2>

            <p className={styles.slideDescription}>
              {currentSlide.description}
            </p>
          </motion.div>

          <div className={styles.slideBottomGlow} />
        </motion.article>
      </AnimatePresence>

      <div className={styles.carouselFooter}>
        <div className={styles.carouselControls}>
          <button
            type="button"
            className={styles.carouselArrow}
            onClick={showPrevious}
            aria-label="Previous slide"
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M15 18L9 12L15 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          <div className={styles.carouselDots} aria-label="Choose a slide">
            {HERO_SLIDES.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                className={`${styles.carouselDot} ${index === activeSlide ? styles.activeCarouselDot : ''}`}
                onClick={() => setActiveSlide(index)}
                aria-label={`Show slide ${index + 1}: ${slide.label}`}
                aria-pressed={index === activeSlide}
              />
            ))}
          </div>

          <button
            type="button"
            className={styles.carouselArrow}
            onClick={showNext}
            aria-label="Next slide"
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M9 18L15 12L9 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>

        <span className={styles.slideCounter}>
          {String(activeSlide + 1).padStart(2, '0')} / {String(HERO_SLIDES.length).padStart(2, '0')}
        </span>
      </div>
    </section>
  );
}

function ProductCard({ product, isInCart, onAddToCart, revealDelay = 0 }) {
  const { ref, isVisible } = useScrollReveal({
    threshold: 0.12,
    rootMargin: '0px 0px -40px 0px',
  });
  const sizes = normalizeSizeOptions(product.sizes);
  const stockQuantity = getStockQuantity(product);

  const isOutOfStock = stockQuantity !== null && stockQuantity <= 0;
  const productPath = `/products/${product.id}`;

  return (
    <article
      ref={ref}
      className={`${styles.productCard} ${isVisible ? styles.revealVisible : ""}`}
      style={{ "--reveal-delay": `${revealDelay}ms` }}
    >
      <Link
        to={productPath}
        className={styles.productImageLink}
        aria-label={`View ${product.name}`}
      >
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt={product.name}
            className={styles.productImage}
            loading="lazy"
          />
        ) : (
          <div className={styles.imagePlaceholder}>
            <span>
              {String(product.name || 'P').charAt(0).toUpperCase()}
            </span>
            <small>No image</small>
          </div>
        )}
      </Link>

      <div className={styles.productInfo}>
        <div className={styles.productTop}>
          {getCategoryName(product) && (
            <span className={styles.productCategory}>
              {getCategoryName(product)}
            </span>
          )}

          <Link to={productPath} className={styles.productName}>
            {product.name}
          </Link>

          {product.description && (
            <p className={styles.productDescription}>
              {product.description}
            </p>
          )}

          {sizes.length > 0 && (
            <div className={styles.productSizes}>
              <span>Available sizes:</span>

              <div className={styles.sizeList}>
                {sizes.map((size) => (
                  <span key={size} className={styles.sizeChip}>
                    {size}
                  </span>
                ))}
              </div>
            </div>
          )}

          <strong className={styles.productPrice}>
            {formatKes(product.priceKes)}
          </strong>
        </div>

        <div className={styles.productActions}>
          <span
            className={`${styles.stockStatus} ${
              isOutOfStock ? styles.outOfStock : styles.inStock
            }`}
          >
            <span className={styles.stockDot} />
            {isOutOfStock ? 'Out of stock' : `${product.stockQuantity} In stock`}
          </span>

          <button
            type="button"
            className={`${styles.addButton} ${
              isInCart ? styles.addedButton : ''
            }`}
            onClick={() => onAddToCart(product)}
            disabled={isOutOfStock || isInCart}
          >
            {isOutOfStock
              ? 'Unavailable'
              : isInCart
                ? '✓ In cart'
                : 'Add to cart'}
          </button>
        </div>
      </div>
    </article>
  );
}

function ProductSkeleton() {
  return (
    <div className={styles.productSkeleton} aria-hidden="true">
      <div className={styles.skeletonImage} />

      <div className={styles.skeletonContent}>
        <span />
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}

export default function Home() {
  const [selectedCategory, setSelectedCategory] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(0);
  const [feedback, setFeedback] = useState('');

  const { items: cartItems, addItem } = useCart();
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchTerm(searchInput.trim());
      setPage(0);
    }, SEARCH_DEBOUNCE);

    return () => window.clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    if (!feedback) return undefined;

    const timer = window.setTimeout(() => {
      setFeedback('');
    }, 2000);

    return () => window.clearTimeout(timer);
  }, [feedback]);

  const {
    data: categoryData,
    isLoading: categoriesLoading,
  } = useQuery({
    queryKey: ['storefront-categories'],
    queryFn: () => categoryApi.getCategories(),
  });

  const categories = useMemo(() => {
    if (Array.isArray(categoryData)) return categoryData;
    if (Array.isArray(categoryData?.content)) return categoryData.content;
    if (Array.isArray(categoryData?.categories)) return categoryData.categories;
    if (Array.isArray(categoryData?.items)) return categoryData.items;

    return [];
  }, [categoryData]);

  const {
    data: productPage,
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: [
      'storefront-products',
      selectedCategory,
      searchTerm,
      page,
    ],
    queryFn: ({ signal }) =>
      productApi.getProducts({
        categoryId: selectedCategory || undefined,
        q: searchTerm || undefined,
        page,
        size: PAGE_SIZE,
        sortBy: 'id',
        sortDir: 'desc',
        signal,
      }),
    keepPreviousData: true,
  });

  const products = useMemo(() => {
    if (Array.isArray(productPage)) return productPage;
    if (Array.isArray(productPage?.content)) return productPage.content;
    if (Array.isArray(productPage?.items)) return productPage.items;
    if (Array.isArray(productPage?.products)) return productPage.products;

    return [];
  }, [productPage]);

  const totalPages = Number(productPage?.totalPages);

  const hasNextPage =
    Number.isFinite(totalPages) && totalPages > 0
      ? page + 1 < totalPages
      : products.length === PAGE_SIZE;

  const hasPreviousPage = page > 0;

  const productIdsInCart = useMemo(
    () => new Set(cartItems.map((item) => String(item.productId))),
    [cartItems]
  );

  const handleAddToCart = (product) => {
    const result = addItem(product);

    setFeedback(
      result?.message ||
      `${product.name} added to your cart.`
    );
  };

  const handleCategoryChange = (categoryId) => {
    setSelectedCategory(categoryId);
    setPage(0);
  };

  const clearSearch = () => {
    setSearchInput('');
    setSearchTerm('');
    setPage(0);
  };

  return (
    <div className={styles.homePage}>
      {/* SHAPPY GIFT HUB HERO */}
      <section className={styles.brandSection} aria-label="Shappy Gift Hub">
        <div className={styles.ambientDecor} aria-hidden="true">
          <span className={`${styles.floatingPetal} ${styles.petalOne}`} />
          <span className={`${styles.floatingPetal} ${styles.petalTwo}`} />
          <span className={`${styles.floatingPetal} ${styles.petalThree}`} />
          <span className={`${styles.floatingPetal} ${styles.petalFour}`} />
          <span className={`${styles.ambientSparkle} ${styles.sparkleOne}`}>✦</span>
          <span className={`${styles.ambientSparkle} ${styles.sparkleTwo}`}>✧</span>
        </div>

        <HeroCarousel prefersReducedMotion={prefersReducedMotion} />

        <aside className={styles.brandPanel}>
          <div className={styles.brandPanelGlow} aria-hidden="true" />

          <motion.div
            className={styles.brandIdentity}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: prefersReducedMotion ? 0 : 0.9, ease: [0.22, 1, 0.36, 1] }}
          >
            <motion.div
              className={styles.giftMarkWrap}
              animate={prefersReducedMotion ? undefined : { y: [0, -7, 0], rotate: [0, 2, 0, -2, 0] }}
              transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut' }}
            >
              <GiftMark />
            </motion.div>

            <h1 className={styles.brandName}>
              <span className={styles.shappyName}>Shappy</span>
              <span className={styles.giftHubName}>Gift Hub</span>
            </h1>

            <p className={styles.brandTagline}>
              Gifts that make life happier.
            </p>

            <p className={styles.brandDescription}>
              Thoughtful gifts, beautiful surprises and unforgettable moments
              for the people who matter most.
            </p>

            <a href="#catalogue" className={styles.browseButton}>
              Browse Gift Packages
              <span className={styles.buttonArrow} aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <path d="M5 12H19M12 5L19 12L12 19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </a>

            <div className={styles.brandPromise}>
              <span className={styles.promiseHeart} aria-hidden="true">♥</span>
              Made for moments that matter
              <span className={styles.promiseHeart} aria-hidden="true">♥</span>
            </div>
          </motion.div>

          <span className={`${styles.brandDecoration} ${styles.brandDecorationOne}`} aria-hidden="true">✦</span>
          <span className={`${styles.brandDecoration} ${styles.brandDecorationTwo}`} aria-hidden="true">♡</span>
        </aside>
      </section>

      <section
        id="catalogue"
        className={styles.catalogue}
        aria-label="Product catalogue"
      >
        <div className={styles.searchContainer}>
          <span className={styles.searchIcon} aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <circle
                cx="10.8"
                cy="10.8"
                r="6.8"
                stroke="currentColor"
                strokeWidth="1.8"
              />
              <path
                d="m16 16 4.2 4.2"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </span>

          <input
            type="text"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search products..."
            aria-label="Search products"
          />

          {searchInput && (
            <button
              type="button"
              className={styles.clearSearch}
              onClick={clearSearch}
              aria-label="Clear search"
            >
              ×
            </button>
          )}

          {isFetching && !isLoading && (
            <span className={styles.searchSpinner} />
          )}
        </div>

        <div
          className={styles.categoryScroller}
          aria-label="Filter by category"
        >
          <button
            type="button"
            className={`${styles.categoryChip} ${
              selectedCategory === '' ? styles.activeCategory : ''
            }`}
            onClick={() => handleCategoryChange('')}
          >
            All products
          </button>

          {!categoriesLoading &&
            categories.map((category) => (
              <button
                type="button"
                key={category.id}
                className={`${styles.categoryChip} ${
                  String(selectedCategory) === String(category.id)
                    ? styles.activeCategory
                    : ''
                }`}
                onClick={() => handleCategoryChange(String(category.id))}
              >
                {category.name}
              </button>
            ))}
        </div>

        {feedback && (
          <p className={styles.feedback} role="status">
            {feedback}
          </p>
        )}

        {isLoading ? (
          <div className={styles.productGrid}>
            {Array.from({ length: 6 }).map((_, index) => (
              <ProductSkeleton key={index} />
            ))}
          </div>
        ) : isError ? (
          <div className={styles.stateCard}>
            <h3>We couldn't load the products.</h3>
            <p>Please check your connection and try again.</p>

            <button type="button" onClick={() => refetch()}>
              Try again
            </button>
          </div>
        ) : products.length === 0 ? (
          <div className={styles.stateCard}>
            <h3>No products found.</h3>
            <p>Try another search or choose a different category.</p>

            {(searchInput || selectedCategory) && (
              <button
                type="button"
                onClick={() => {
                  clearSearch();
                  handleCategoryChange('');
                }}
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className={styles.productGrid}>
              {products.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isInCart={productIdsInCart.has(String(product.id))}
                  onAddToCart={handleAddToCart}
                  revealDelay={(index % 4) * 85}
                />
              ))}
            </div>

            {(hasPreviousPage || hasNextPage) && (
              <div className={styles.pagination}>
                <button
                  type="button"
                  disabled={!hasPreviousPage || isFetching}
                  onClick={() =>
                    setPage((current) => Math.max(0, current - 1))
                  }
                >
                  Previous
                </button>

                <span>
                  Page {page + 1}
                  {totalPages > 0 ? ` of ${totalPages}` : ''}
                </span>

                <button
                  type="button"
                  disabled={!hasNextPage || isFetching}
                  onClick={() =>
                    setPage((current) => current + 1)
                  }
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
