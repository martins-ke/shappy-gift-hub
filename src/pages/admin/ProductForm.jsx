import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { adminProductApi } from '../../api/adminProductApi';
import { adminCategoryApi } from '../../api/adminCategoryApi';
import styles from './ProductForm.module.css';

const MAX_IMAGE_SIZE = 10 * 1024 * 1024;

const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
];

const initialForm = {
  categoryId: '',
  name: '',
  description: '',
  priceKes: '',
  imageUrl: '',
  stockQuantity: '',
  sizes: '',
  active: true,
};

function getErrorMessage(error, fallback) {
  return (
    error.response?.data?.message ||
    error.response?.data?.detail ||
    error.response?.data?.body?.message ||
    error.message ||
    fallback
  );
}

function ProductForm() {
  const { id } = useParams();
  const isEditing = Boolean(id);

  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const canSubmitStep2Ref = useRef(false);

  const [form, setForm] = useState(initialForm);
  const [step, setStep] = useState(1);

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [categoryName, setCategoryName] = useState('');
  const [categorySlug, setCategorySlug] = useState('');
  const [categoryError, setCategoryError] = useState('');

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: adminCategoryApi.getCategories,
  });

  const productQuery = useQuery({
    queryKey: ['admin-product', id],
    queryFn: () => adminProductApi.getProduct(id),
    enabled: isEditing,
  });

  // RESET STEP WHEN PRODUCT ROUTE CHANGES

  useEffect(() => {
    canSubmitStep2Ref.current = false;
    setStep(1);
    setErrors({});
    setServerError('');
    setSuccessMessage('');
  }, [id]);

  // PREVENT ACCIDENTAL DOUBLE-CLICK OR SAME-TICK SUBMIT ON STEP 2 ENTRY

  useEffect(() => {
    if (step !== 2) {
      canSubmitStep2Ref.current = false;
      return undefined;
    }

    const timer = setTimeout(() => {
      canSubmitStep2Ref.current = true;
    }, 250);

    return () => {
      clearTimeout(timer);
      canSubmitStep2Ref.current = false;
    };
  }, [step]);

  // LOAD EXISTING PRODUCT

  useEffect(() => {
    if (!productQuery.data) return;

    const product = productQuery.data;

    setForm({
      categoryId: String(product.category?.id || ''),
      name: product.name || '',
      description: product.description || '',
      priceKes: String(product.priceKes ?? ''),
      imageUrl: product.imageUrl || '',
      stockQuantity: String(product.stockQuantity ?? ''),
      sizes: product.sizes || '',
      active: product.active ?? true,
    });
  }, [productQuery.data]);

  // CREATE IMAGE PREVIEW

  useEffect(() => {
    if (!selectedImage) {
      setImagePreview('');
      return undefined;
    }

    const objectUrl = URL.createObjectURL(selectedImage);

    setImagePreview(objectUrl);

    return () => {
      URL.revokeObjectURL(objectUrl);
    };
  }, [selectedImage]);

  // CREATE CATEGORY

  const createCategoryMutation = useMutation({
    mutationFn: adminCategoryApi.createCategory,

    onSuccess: async (category) => {
      await queryClient.invalidateQueries({
        queryKey: ['categories'],
      });

      setForm((prev) => ({
        ...prev,
        categoryId: String(category.id),
      }));

      setCategoryName('');
      setCategorySlug('');
      setCategoryError('');
      setShowCategoryForm(false);
    },

    onError: (error) => {
      setCategoryError(
        getErrorMessage(
          error,
          'Unable to create category. Please try again.'
        )
      );
    },
  });

  // CREATE / UPDATE PRODUCT

  const productMutation = useMutation({
    mutationFn: (data) =>
      isEditing
        ? adminProductApi.updateProduct(id, data)
        : adminProductApi.createProduct(data),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['admin-products'],
      });

      await queryClient.invalidateQueries({
        queryKey: ['products'],
      });

      await queryClient.invalidateQueries({
        queryKey: ['admin-product', id],
      });

      setSuccessMessage(
        isEditing
          ? 'Product updated successfully.'
          : 'Product created successfully.'
      );

      navigate('/admin/products', {
        replace: true,
        state: {
          message: isEditing
            ? 'Product updated successfully.'
            : 'Product created successfully.',
        },
      });
    },

    onError: (error) => {
      setServerError(
        getErrorMessage(
          error,
          'Unable to save product. Please check your details and try again.'
        )
      );
    },
  });

  // HANDLE FORM CHANGES

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;

    if (name === 'imageUrl') {
      setSelectedImage(null);

      if (cameraInputRef.current) {
        cameraInputRef.current.value = '';
      }

      if (galleryInputRef.current) {
        galleryInputRef.current.value = '';
      }
    }

    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));

    setErrors((prev) => ({
      ...prev,
      [name]: '',
    }));

    setServerError('');
  };

  // HANDLE IMAGE SELECTION

  const handleImageSelection = (e) => {
    const file = e.target.files?.[0];

    // Allow the same file to be selected again later.
    e.target.value = '';

    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      setErrors((prev) => ({
        ...prev,
        imageUrl: 'Choose a JPG, PNG, or WebP image.',
      }));

      return;
    }

    if (file.size > MAX_IMAGE_SIZE) {
      setErrors((prev) => ({
        ...prev,
        imageUrl: 'Image must not exceed 10 MB.',
      }));

      return;
    }

    setSelectedImage(file);

    setErrors((prev) => ({
      ...prev,
      imageUrl: '',
    }));

    setServerError('');
  };

  // REMOVE SELECTED OR EXISTING IMAGE

  const handleRemoveImage = () => {
    setSelectedImage(null);

    setForm((prev) => ({
      ...prev,
      imageUrl: '',
    }));

    setErrors((prev) => ({
      ...prev,
      imageUrl: '',
    }));

    if (cameraInputRef.current) {
      cameraInputRef.current.value = '';
    }

    if (galleryInputRef.current) {
      galleryInputRef.current.value = '';
    }

    setServerError('');
  };

  // VALIDATE PRODUCT INFORMATION

  const getProductInformationErrors = () => {
    const newErrors = {};

    if (!form.categoryId) {
      newErrors.categoryId = 'Select a product category.';
    }

    if (!form.name.trim()) {
      newErrors.name = 'Product name is required.';
    } else if (form.name.trim().length > 160) {
      newErrors.name = 'Product name cannot exceed 160 characters.';
    }

    if (selectedImage) {
      if (!ALLOWED_IMAGE_TYPES.includes(selectedImage.type)) {
        newErrors.imageUrl = 'Choose a JPG, PNG, or WebP image.';
      } else if (selectedImage.size > MAX_IMAGE_SIZE) {
        newErrors.imageUrl = 'Image must not exceed 10 MB.';
      }
    } else if (form.imageUrl.trim()) {
      try {
        const url = new URL(form.imageUrl.trim());

        if (!['http:', 'https:'].includes(url.protocol)) {
          newErrors.imageUrl = 'Image URL must use HTTP or HTTPS.';
        }
      } catch {
        newErrors.imageUrl = 'Enter a valid image URL.';
      }

      if (form.imageUrl.trim().length > 500) {
        newErrors.imageUrl = 'Image URL cannot exceed 500 characters.';
      }
    }

    return newErrors;
  };

  const validateProductInformation = () => {
    const newErrors = getProductInformationErrors();

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  // VALIDATE PRICING AND INVENTORY

  const getPricingErrors = () => {
    const newErrors = {};

    if (
      form.priceKes === '' ||
      !Number.isSafeInteger(Number(form.priceKes)) ||
      Number(form.priceKes) <= 0
    ) {
      newErrors.priceKes =
        'Enter a valid whole-number price greater than zero.';
    }

    if (
      form.stockQuantity === '' ||
      !Number.isSafeInteger(Number(form.stockQuantity)) ||
      Number(form.stockQuantity) < 0
    ) {
      newErrors.stockQuantity =
        'Enter a valid stock quantity of zero or more.';
    }

    if (form.sizes.length > 255) {
      newErrors.sizes = 'Sizes cannot exceed 255 characters.';
    }

    return newErrors;
  };

  // STEP NAVIGATION

  const handleContinue = (e) => {
    e?.preventDefault();

    if (!validateProductInformation()) return;

    canSubmitStep2Ref.current = false;
    setServerError('');
    setStep(2);
  };

  const handleBack = () => {
    canSubmitStep2Ref.current = false;
    setServerError('');
    setStep(1);
  };

  // FINAL SUBMISSION

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (step !== 2) {
      handleContinue();
      return;
    }

    if (!canSubmitStep2Ref.current) {
      return;
    }

    const informationErrors = getProductInformationErrors();
    const pricingErrors = getPricingErrors();

    const newErrors = {
      ...informationErrors,
      ...pricingErrors,
    };

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      if (Object.keys(informationErrors).length > 0) {
        setStep(1);
      }

      return;
    }

    setServerError('');

    try {
      let imageUrl = form.imageUrl.trim() || null;

      // UPLOAD IMAGE TO CLOUDINARY FIRST

      if (selectedImage) {
        setIsUploadingImage(true);

        const uploadedImage =
          await adminProductApi.uploadProductImage(selectedImage);

        if (!uploadedImage?.imageUrl) {
          throw new Error(
            'The image was uploaded, but no image URL was returned.'
          );
        }

        imageUrl = uploadedImage.imageUrl;

        // Keep the returned URL in the form.
        // This prevents uploading the same image again if saving the
        // product subsequently fails.
        setForm((prev) => ({
          ...prev,
          imageUrl,
        }));

        setSelectedImage(null);
        setIsUploadingImage(false);
      }

      const payload = {
        categoryId: Number(form.categoryId),
        name: form.name.trim(),
        description: form.description.trim(),
        priceKes: Number(form.priceKes),
        imageUrl,
        stockQuantity: Number(form.stockQuantity),
        sizes: form.sizes.trim() || null,
      };

      if (isEditing) {
        payload.active = form.active;
      }

      await productMutation.mutateAsync(payload);
    } catch (error) {
      setServerError(
        getErrorMessage(
          error,
          'Unable to save product. Please try again.'
        )
      );
    } finally {
      setIsUploadingImage(false);
    }
  };

  // CREATE CATEGORY

  const handleCreateCategory = (e) => {
    e.preventDefault();

    if (!categoryName.trim()) {
      setCategoryError('Category name is required.');
      return;
    }

    if (categoryName.trim().length > 100) {
      setCategoryError('Category name cannot exceed 100 characters.');
      return;
    }

    if (categorySlug.length > 120) {
      setCategoryError('Category slug cannot exceed 120 characters.');
      return;
    }

    createCategoryMutation.mutate({
      name: categoryName.trim(),
      slug: categorySlug.trim() || null,
    });
  };

  // LOADING

  if (isEditing && productQuery.isLoading) {
    return (
      <div className={styles.loading}>
        Loading product...
      </div>
    );
  }

  // LOADING ERROR

  if (isEditing && productQuery.isError) {
    return (
      <div className={styles.page}>
        <div className={styles.errorBox}>
          Unable to load this product.

          <button onClick={() => productQuery.refetch()}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  const categories = categoriesQuery.data || [];

  const currentImagePreview = selectedImage
    ? imagePreview
    : form.imageUrl;

  const isSaving =
    productMutation.isPending || isUploadingImage;

  return (
    <main className={styles.page}>

      {/* PAGE HEADER */}

      <header className={styles.header}>
        <Link to="/admin/products" className={styles.backLink}>
          <span aria-hidden="true">←</span>
          Back
        </Link>

        <h1>
          {isEditing ? 'Edit product' : 'Add product'}
        </h1>
      </header>

      <form
        className={styles.form}
        onSubmit={handleSubmit}
        noValidate
      >

        {/* STEP 1: PRODUCT INFORMATION */}

        {step === 1 && (
          <section className={styles.card}>

            <div className={styles.sectionHeader}>
              <h2>Product information</h2>
            </div>

            <div className={styles.field}>
              <label htmlFor="name">
                Product name *
              </label>

              <input
                id="name"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="e.g. Men's Casual Sneakers"
                maxLength={160}
                className={errors.name ? styles.invalid : ''}
              />

              {errors.name && (
                <span className={styles.fieldError}>
                  {errors.name}
                </span>
              )}
            </div>

            <div className={styles.field}>
              <label htmlFor="description">
                Description
              </label>

              <textarea
                id="description"
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Describe the product..."
                rows={5}
              />
            </div>

            <div className={styles.field}>
              <div className={styles.labelRow}>
                <label htmlFor="categoryId">
                  Category *
                </label>

                <button
                  type="button"
                  className={styles.textButton}
                  onClick={() => {
                    setShowCategoryForm((prev) => !prev);
                    setCategoryError('');
                  }}
                >
                  {showCategoryForm ? 'Close' : '+ New category'}
                </button>
              </div>

              <select
                id="categoryId"
                name="categoryId"
                value={form.categoryId}
                onChange={handleChange}
                className={errors.categoryId ? styles.invalid : ''}
                disabled={categoriesQuery.isLoading}
              >
                <option value="">
                  {categoriesQuery.isLoading
                    ? 'Loading categories...'
                    : 'Select a category'}
                </option>

                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>

              {errors.categoryId && (
                <span className={styles.fieldError}>
                  {errors.categoryId}
                </span>
              )}

              {categoriesQuery.isError && (
                <span className={styles.fieldError}>
                  Unable to load categories. Refresh and try again.
                </span>
              )}

              {showCategoryForm && (
                <div className={styles.categoryPanel}>
                  <h3>Create category</h3>

                  <div className={styles.field}>
                    <label htmlFor="categoryName">
                      Category name *
                    </label>

                    <input
                      id="categoryName"
                      value={categoryName}
                      onChange={(e) => {
                        setCategoryName(e.target.value);
                        setCategoryError('');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleCreateCategory(e);
                        }
                      }}
                      placeholder="e.g. Footwear"
                      maxLength={100}
                    />
                  </div>

                  <div className={styles.field}>
                    <label htmlFor="categorySlug">
                      Slug (optional)
                    </label>

                    <input
                      id="categorySlug"
                      value={categorySlug}
                      onChange={(e) => {
                        setCategorySlug(e.target.value);
                        setCategoryError('');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleCreateCategory(e);
                        }
                      }}
                      placeholder="e.g. footwear"
                      maxLength={120}
                    />

                    <span className={styles.hint}>
                      Leave blank to generate it from the category name.
                    </span>
                  </div>

                  {categoryError && (
                    <div className={styles.fieldError} role="alert">
                      {categoryError}
                    </div>
                  )}

                  <button
                    type="button"
                    className={styles.categoryButton}
                    disabled={createCategoryMutation.isPending}
                    onClick={handleCreateCategory}
                  >
                    {createCategoryMutation.isPending
                      ? 'Creating...'
                      : 'Create category'}
                  </button>
                </div>
              )}
            </div>

            {/* PRODUCT IMAGE */}

            <div className={styles.field}>
              <label>
                Product image
              </label>

              <div className={styles.imageUpload}>
                <div className={styles.imageUploadActions}>

                  <button
                    type="button"
                    className={styles.uploadButton}
                    onClick={() => cameraInputRef.current?.click()}
                  >
                    <span aria-hidden="true">📷</span>
                    Take photo
                  </button>

                  <button
                    type="button"
                    className={styles.uploadButton}
                    onClick={() => galleryInputRef.current?.click()}
                  >
                    <span aria-hidden="true">🖼</span>
                    Choose image
                  </button>

                  <button
                    type="button"
                    className={styles.removeImageButton}
                    onClick={handleRemoveImage}
                    disabled={!selectedImage && !form.imageUrl}
                  >
                    Remove image
                  </button>

                </div>

                {/* CAMERA INPUT */}

                <input
                  ref={cameraInputRef}
                  className={styles.hiddenFileInput}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  capture="environment"
                  onChange={handleImageSelection}
                  tabIndex={-1}
                  aria-label="Take a product photo"
                />

                {/* GALLERY / FILE INPUT */}

                <input
                  ref={galleryInputRef}
                  className={styles.hiddenFileInput}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageSelection}
                  tabIndex={-1}
                  aria-label="Choose a product image"
                />

                <span className={styles.hint}>
                  Take a new photo or choose an existing image.
                  JPG, PNG and WebP are supported. Maximum size: 10 MB.
                </span>

                {selectedImage && (
                  <div className={styles.selectedFile}>
                    <strong>Selected image:</strong>
                    <span>{selectedImage.name}</span>
                    <small>
                      This image will be uploaded when you save the product.
                    </small>
                  </div>
                )}
              </div>

              {/* OPTIONAL IMAGE URL */}

              <div className={styles.imageUrlField}>
                <label htmlFor="imageUrl">
                  Or enter an image URL
                </label>

                <input
                  id="imageUrl"
                  name="imageUrl"
                  type="url"
                  value={form.imageUrl}
                  onChange={handleChange}
                  placeholder="https://example.com/product.jpg"
                  maxLength={500}
                  className={errors.imageUrl ? styles.invalid : ''}
                />

                <span className={styles.hint}>
                  An uploaded photo takes priority over this URL.
                </span>
              </div>

              {errors.imageUrl && (
                <span className={styles.fieldError}>
                  {errors.imageUrl}
                </span>
              )}

              {currentImagePreview && !errors.imageUrl && (
                <div className={styles.imagePreview}>
                  <img
                    src={currentImagePreview}
                    alt="Product preview"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                </div>
              )}
            </div>

          </section>
        )}

        {/* STEP 2: PRICING AND INVENTORY */}

        {step === 2 && (
          <section className={styles.card}>

            <div className={styles.sectionHeader}>
              <h2>Pricing and inventory</h2>
            </div>

            <div className={styles.twoColumns}>

              <div className={styles.field}>
                <label htmlFor="priceKes">
                  Price (KES) *
                </label>

                <div className={styles.inputWithPrefix}>
                  <span>KSh</span>

                  <input
                    id="priceKes"
                    name="priceKes"
                    type="number"
                    min="1"
                    step="1"
                    value={form.priceKes}
                    onChange={handleChange}
                    placeholder="2500"
                    className={errors.priceKes ? styles.invalid : ''}
                  />
                </div>

                {errors.priceKes && (
                  <span className={styles.fieldError}>
                    {errors.priceKes}
                  </span>
                )}
              </div>

              <div className={styles.field}>
                <label htmlFor="stockQuantity">
                  Stock quantity *
                </label>

                <input
                  id="stockQuantity"
                  name="stockQuantity"
                  type="number"
                  min="0"
                  step="1"
                  value={form.stockQuantity}
                  onChange={handleChange}
                  placeholder="50"
                  className={
                    errors.stockQuantity ? styles.invalid : ''
                  }
                />

                {errors.stockQuantity && (
                  <span className={styles.fieldError}>
                    {errors.stockQuantity}
                  </span>
                )}
              </div>

            </div>

            <div className={styles.field}>
              <label htmlFor="sizes">
                Available sizes (optional)
              </label>

              <input
                id="sizes"
                name="sizes"
                value={form.sizes}
                onChange={handleChange}
                placeholder="S, M, L, XL"
                maxLength={255}
                className={errors.sizes ? styles.invalid : ''}
              />

              <span className={styles.hint}>
                Separate sizes with commas. Leave blank if the product
                has no sizes.
              </span>

              {errors.sizes && (
                <span className={styles.fieldError}>
                  {errors.sizes}
                </span>
              )}
            </div>

            {isEditing && (
              <label className={styles.activeToggle}>
                <input
                  type="checkbox"
                  name="active"
                  checked={form.active}
                  onChange={handleChange}
                />

                <span>
                  <strong>Product is active</strong>

                  <small>
                    Active products can appear in the public storefront.
                  </small>
                </span>
              </label>
            )}

          </section>
        )}

        {serverError && (
          <div className={styles.errorBox} role="alert">
            {serverError}
          </div>
        )}

        {successMessage && (
          <div className={styles.successBox} role="status">
            {successMessage}
          </div>
        )}

        {/* FORM ACTIONS */}

        <div
          className={`${styles.formActions} ${
            step === 2 ? styles.finalActions : ''
          }`}
        >

          {step === 2 && (
            <button
              type="button"
              className={styles.backStepButton}
              onClick={handleBack}
            >
              ← Back
            </button>
          )}

          <Link
            to="/admin/products"
            className={styles.cancelButton}
          >
            Cancel
          </Link>

          {step === 1 ? (
            <button
              key="continue-step-1"
              type="button"
              className={styles.submitButton}
              onClick={handleContinue}
              disabled={categoriesQuery.isLoading}
            >
              Continue
              <span aria-hidden="true">→</span>
            </button>
          ) : (
            <button
              key="submit-step-2"
              type="submit"
              className={styles.submitButton}
              disabled={isSaving}
            >
              {isUploadingImage
                ? 'Uploading image...'
                : productMutation.isPending
                  ? 'Saving...'
                  : isEditing
                    ? 'Save changes'
                    : 'Create product'}
            </button>
          )}

        </div>

      </form>
    </main>
  );
}

export default ProductForm;