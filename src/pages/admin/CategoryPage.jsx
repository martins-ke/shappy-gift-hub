import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { adminCategoryApi } from '../../api/adminCategoryApi';
import styles from './CategoryPage.module.css';

function CategoryPage() {
  const queryClient = useQueryClient();

  const [showCreateForm, setShowCreateForm] = useState(false);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');

  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // FETCH CATEGORIES

  const categoriesQuery = useQuery({
    queryKey: ['categories'],
    queryFn: adminCategoryApi.getCategories,
  });

  // CREATE CATEGORY

  const createMutation = useMutation({
    mutationFn: adminCategoryApi.createCategory,

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['categories'],
      });

      setName('');
      setSlug('');
      setErrors({});
      setServerError('');
      setShowCreateForm(false);
      setSuccessMessage('Category created successfully.');

      window.setTimeout(() => {
        setSuccessMessage('');
      }, 4000);
    },

    onError: (error) => {
      setServerError(
        error.response?.data?.message ||
        error.response?.data?.detail ||
        'Unable to create category. Please try again.'
      );
    },
  });

  // TOGGLE CREATE FORM

  const toggleCreateForm = () => {
    setShowCreateForm((prev) => !prev);
    setErrors({});
    setServerError('');
    setSuccessMessage('');
  };

  // VALIDATION

  const validate = () => {
    const nextErrors = {};

    if (!name.trim()) {
      nextErrors.name = 'Category name is required.';
    } else if (name.trim().length > 100) {
      nextErrors.name = 'Category name cannot exceed 100 characters.';
    }

    if (slug.length > 120) {
      nextErrors.slug = 'Category slug cannot exceed 120 characters.';
    }

    setErrors(nextErrors);

    return Object.keys(nextErrors).length === 0;
  };

  // SUBMIT

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!validate()) return;

    setServerError('');
    setSuccessMessage('');

    createMutation.mutate({
      name: name.trim(),
      slug: slug.trim() || null,
    });
  };

  const categories = categoriesQuery.data || [];

  return (
    <main className={styles.page}>

      {/* PAGE HEADER */}

      <header className={styles.header}>
        <h1>Categories</h1>

        <p>
          Organize your products into categories.
        </p>
      </header>

      {/* PAGE ACTIONS */}

      <div className={styles.actions}>

        <Link
          to="/admin/products"
          className={`${styles.actionButton} ${styles.viewProductsButton}`}
        >
          View products
          <span aria-hidden="true">→</span>
        </Link>

        <button
          type="button"
          className={`${styles.actionButton} ${styles.createToggleButton}`}
          onClick={toggleCreateForm}
          aria-expanded={showCreateForm}
          aria-controls="category-create-form"
        >
          {showCreateForm ? 'Close form' : '+ Create category'}
        </button>

      </div>

      {/* SUCCESS MESSAGE */}

      {successMessage && (
        <div className={styles.successMessage} role="status">
          {successMessage}
        </div>
      )}

      {/* CREATE CATEGORY FORM - HIDDEN BY DEFAULT */}

      {showCreateForm && (
        <section
          id="category-create-form"
          className={styles.formCard}
        >
          <div className={styles.formHeader}>
            <div>
              <h2>Create category</h2>
            </div>

            <button
              type="button"
              className={styles.closeButton}
              onClick={toggleCreateForm}
              aria-label="Close category form"
            >
              ×
            </button>
          </div>

          <form onSubmit={handleSubmit} noValidate>

            <div className={styles.formFields}>

              {/* CATEGORY NAME */}

              <div className={styles.field}>
                <label htmlFor="categoryName">
                  Category name *
                </label>

                <input
                  id="categoryName"
                  type="text"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setErrors((prev) => ({
                      ...prev,
                      name: '',
                    }));
                    setServerError('');
                  }}
                  placeholder="e.g. Dresses"
                  maxLength={100}
                  className={errors.name ? styles.invalid : ''}
                />

                {errors.name && (
                  <span className={styles.fieldError}>
                    {errors.name}
                  </span>
                )}
              </div>

              {/* CATEGORY SLUG */}

              <div className={styles.field}>
                <label htmlFor="categorySlug">
                  Category slug
                </label>

                <input
                  id="categorySlug"
                  type="text"
                  value={slug}
                  onChange={(e) => {
                    setSlug(e.target.value);
                    setErrors((prev) => ({
                      ...prev,
                      slug: '',
                    }));
                    setServerError('');
                  }}
                  placeholder="e.g. dresses"
                  maxLength={120}
                  className={errors.slug ? styles.invalid : ''}
                />

                {errors.slug && (
                  <span className={styles.fieldError}>
                    {errors.slug}
                  </span>
                )}
              </div>

            </div>

            <p className={styles.hint}>
              Slug is optional. Leave it blank to generate it from the category name.
            </p>

            {serverError && (
              <div className={styles.errorMessage} role="alert">
                {serverError}
              </div>
            )}

            <div className={styles.formActions}>
              <button
                type="submit"
                className={styles.submitButton}
                disabled={createMutation.isPending}
              >
                {createMutation.isPending
                  ? 'Creating...'
                  : 'Create category'}
              </button>
            </div>

          </form>
        </section>
      )}

      {/* CATEGORIES LIST */}

      <section className={styles.listCard}>

        <div className={styles.listHeader}>
          <h2>Your categories</h2>

          <span className={styles.count}>
            {categories.length}
          </span>
        </div>

        {categoriesQuery.isLoading ? (
          <div className={styles.stateMessage}>
            Loading categories...
          </div>
        ) : categoriesQuery.isError ? (
          <div className={styles.stateMessage}>
            <p>Unable to load categories.</p>

            <button
              type="button"
              onClick={() => categoriesQuery.refetch()}
            >
              Try again
            </button>
          </div>
        ) : categories.length === 0 ? (
          <div className={styles.emptyState}>
            <div className={styles.emptyIcon}>▤</div>

            <h3>No categories yet</h3>

            <p>
              Create your first category to start organizing products.
            </p>
          </div>
        ) : (
          <div className={styles.categoryList}>

            {categories.map((category) => (
              <div
                className={styles.categoryItem}
                key={category.id}
              >
                <div className={styles.categoryIcon}>
                  ▤
                </div>

                <div className={styles.categoryInfo}>
                  <strong>{category.name}</strong>

                  {category.slug && (
                    <span>{category.slug}</span>
                  )}
                </div>

                <span className={styles.categoryId}>
                  #{category.id}
                </span>
              </div>
            ))}

          </div>
        )}

      </section>

    </main>
  );
}

export default CategoryPage;