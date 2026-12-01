import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MdSearch } from 'react-icons/md';
import { adminProductApi } from '../../api/adminProductApi';
import { adminCategoryApi } from '../../api/adminCategoryApi';
import styles from './ProductList.module.css';

const formatKES = (amount) =>
  new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    maximumFractionDigits: 0,
  }).format(amount || 0);

function ProductList() {
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [page, setPage] = useState(0);
  const [serverError, setServerError] = useState('');

  const productsQuery = useQuery({
    queryKey: ['admin-products', search, categoryId, page],
    queryFn: () =>
      adminProductApi.getProducts({
        q: search,
        categoryId: categoryId || undefined,
        page,
        size: 10,
      }),
    placeholderData: (previousData) => previousData,
  });

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: adminCategoryApi.getCategories,
  });

  const archiveMutation = useMutation({
    mutationFn: (id) => adminProductApi.toggleArchive(id),
    onSuccess: () => {
      setServerError('');
      queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
    },
    onError: (error) => {
      setServerError(
        error.response?.data?.message ||
        error.response?.data?.detail ||
        'Unable to update product status.'
      );
    },
  });

  const products = productsQuery.data?.content || [];
  const totalPages = productsQuery.data?.totalPages || 0;
  const totalElements = productsQuery.data?.totalElements || 0;

  const handleArchive = (product) => {
    const action = product.active ? 'archive' : 'reactivate';

    if (!window.confirm(`Are you sure you want to ${action} "${product.name}"?`)) {
      return;
    }

    setServerError('');
    archiveMutation.mutate(product.id);
  };

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1>Products Inventory</h1>
          <p>Manage your store's products, prices and stock.</p>
        </div>

        {products.length > 0 && (
          <Link to="/admin/products/new" className={styles.addButton}>
            <span>+</span> Add product
          </Link>
        )}
      </header>

      {products.length > 0 && (
        <section className={styles.toolbar}>
          <div className={styles.searchBox}>
            <MdSearch size={16} />
            <input
              type="search"
              placeholder="Search products..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
          />
        </div>

        <div className={styles.selectWrap}>
          <select
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPage(0);
            }}
            aria-label="Filter products by category"
          >
            <option value="">All categories</option>
            {categoriesQuery.data?.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>

        <span className={styles.countChip}>
          {totalElements} {totalElements === 1 ? 'product' : 'products'}
        </span>
      </section>
      )}

      {serverError && (
        <div className={styles.errorMessage} role="alert">
          {serverError}
        </div>
      )}

      {productsQuery.isLoading ? (
        <div className={styles.loading}>Loading products...</div>
      ) : productsQuery.isError ? (
        <div className={styles.emptyState}>
          <h3>Unable to load products</h3>
          <p>Please check your connection and try again.</p>
          <button onClick={() => productsQuery.refetch()}>Try again</button>
        </div>
      ) : products.length === 0 ? (
        <div className={styles.emptyState}>
          <h3>No products found</h3>
          <p>
            {search || categoryId
              ? 'Try another search or category.'
              : 'You have not added any products yet.'}
          </p>

          {!search && !categoryId && (
            <Link to="/admin/products/new" className={styles.addButton}>
              Add your first product
            </Link>
          )}
        </div>
      ) : (
        <>
          <section className={styles.sectionCard}>
            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {products.map((product) => (
                    <tr key={product.id}>
                      <td>
                        <strong className={styles.productName}>
                          {product.name}
                        </strong>
                      </td>

                      <td>{product.category?.name || 'Uncategorized'}</td>

                      <td>
                        <span className={styles.moneyValue}>
                          {formatKES(product.priceKes)}
                        </span>
                      </td>

                      <td>
                        <strong
                          className={
                            product.stockQuantity === 0
                              ? styles.outOfStock
                              : product.stockQuantity <= 5
                                ? styles.lowStock
                                : styles.stock
                          }
                        >
                          {product.stockQuantity}
                        </strong>
                      </td>

                      <td>
                        <span
                          className={`${styles.pill} ${
                            product.active ? styles.pillActive : styles.pillArchived
                          }`}
                        >
                          {product.active ? 'Active' : 'Archived'}
                        </span>
                      </td>

                      <td style={{ textAlign: 'right' }}>
                        <div className={styles.actions}>
                          <Link
                            to={`/admin/products/${product.id}/edit`}
                            className={styles.viewRowBtn}
                          >
                            Edit
                          </Link>

                          <button
                            type="button"
                            className={
                              product.active
                                ? styles.dangerRowBtn
                                : styles.successRowBtn
                            }
                            disabled={archiveMutation.isPending}
                            onClick={() => handleArchive(product)}
                          >
                            {archiveMutation.isPending
                              ? 'Saving...'
                              : product.active
                                ? 'Archive'
                                : 'Restore'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className={styles.pagination}>
            <span>
              Page {page + 1} of {Math.max(totalPages, 1)}
            </span>

            <div>
              <button
                disabled={page === 0 || productsQuery.isFetching}
                onClick={() => setPage((current) => current - 1)}
              >
                Previous
              </button>

              <button
                disabled={page + 1 >= totalPages || productsQuery.isFetching}
                onClick={() => setPage((current) => current + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </main>
  );
}

export default ProductList;