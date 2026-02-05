    const API_URL = 'https://api.escuelajs.co/api/v1/products';
    const productsBody = document.getElementById('productsBody');
    const statusEl = document.getElementById('status');
    const refreshBtn = document.getElementById('refreshBtn');
    const searchInput = document.getElementById('searchInput');
    const pageSizeInput = document.getElementById('pageSizeInput');
    const paginationInfo = document.getElementById('paginationInfo');
    const paginationEl = document.getElementById('pagination');
    const createBtn = document.getElementById('createBtn');
    const exportBtn = document.getElementById('exportBtn');
    const productModalEl = document.getElementById('productModal');
    const productModal = new bootstrap.Modal(productModalEl);
    const productModalTitle = document.getElementById('productModalTitle');
    const productModalMeta = document.getElementById('productModalMeta');
    const productModalImages = document.getElementById('productModalImages');
    const modalTitleInput = document.getElementById('modalTitleInput');
    const modalPriceInput = document.getElementById('modalPriceInput');
    const modalDescriptionInput = document.getElementById('modalDescriptionInput');
    const modalImagesInput = document.getElementById('modalImagesInput');
    const modalCategoryInput = document.getElementById('modalCategoryInput');
    const modalStatus = document.getElementById('modalStatus');
    const modalSaveBtn = document.getElementById('modalSaveBtn');
    const createModalEl = document.getElementById('createModal');
    const createModal = new bootstrap.Modal(createModalEl);
    const createTitleInput = document.getElementById('createTitleInput');
    const createPriceInput = document.getElementById('createPriceInput');
    const createDescriptionInput = document.getElementById('createDescriptionInput');
    const createImagesInput = document.getElementById('createImagesInput');
    const createCategorySelect = document.getElementById('createCategorySelect');
    const createStatus = document.getElementById('createStatus');
    const createSaveBtn = document.getElementById('createSaveBtn');
    const sortButtons = document.querySelectorAll('.sort-btn');
    let allProducts = [];
    let allCategories = [];
    let viewProducts = [];
    let currentPage = 1;
    let sortField = null;
    let sortDir = 'asc';
    let currentProduct = null;

    function escapeHtml(value) {
      if (value === null || value === undefined) return '';
      return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/\"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    function setStatus(type, message) {
      statusEl.innerHTML = `
        <span class="status-pill badge bg-${type}">${message}</span>
      `;
    }

    function formatPrice(price) {
      if (typeof price !== 'number') return price ?? '-';
      return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(price);
    }

    function initTooltips() {
      const tooltipTriggerList = document.querySelectorAll('[data-bs-toggle="tooltip"]');
      tooltipTriggerList.forEach((el) => bootstrap.Tooltip.getOrCreateInstance(el));
    }

    function renderTable(products) {
      if (!products.length) {
        productsBody.innerHTML = `
          <tr>
            <td colspan="5" class="text-center text-muted py-4">Không có kết quả phù hợp</td>
          </tr>
        `;
        return;
      }

      productsBody.innerHTML = products.map((product) => {
        const categoryName = product?.category?.name ?? 'N/A';
        const description = escapeHtml(product?.description ?? 'No description');
        const images = Array.isArray(product?.images) ? product.images : [];
        const imageHtml = images.length
          ? images.map((src) => `<img src="${src}" alt="${escapeHtml(product.title)}" loading="lazy" />`).join('')
          : '<span class="text-muted">No images</span>';

        return `
          <tr data-id="${product.id}" data-bs-toggle="tooltip" data-bs-title="${description}">
            <td>${product.id}</td>
            <td>${escapeHtml(product.title)}</td>
            <td>${formatPrice(product.price)}</td>
            <td>${escapeHtml(categoryName)}</td>
            <td><div class="img-stack d-flex flex-wrap">${imageHtml}</div></td>
          </tr>
        `;
      }).join('');

      initTooltips();
    }

    function fillModal(product) {
      if (!product) return;
      const categoryName = product?.category?.name ?? 'N/A';
      const images = Array.isArray(product?.images) ? product.images : [];

      productModalTitle.textContent = product.title || 'Product Detail';
      productModalMeta.textContent = `ID ${product.id} · ${categoryName}`;
      productModalImages.innerHTML = images.length
        ? images.map((src) => `<img src="${src}" alt="${escapeHtml(product.title)}" loading="lazy" />`).join('')
        : '<span class="text-muted">No images</span>';

      modalTitleInput.value = product.title ?? '';
      modalPriceInput.value = product.price ?? '';
      modalDescriptionInput.value = product.description ?? '';
      modalImagesInput.value = images.join(', ');
      modalCategoryInput.value = product?.category?.id ?? '';
      modalStatus.textContent = '';
    }

    function openProductModal(product) {
      currentProduct = product;
      fillModal(product);
      productModal.show();
    }

    function renderPagination(totalItems, pageSize) {
      const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
      currentPage = Math.min(currentPage, totalPages);

      const startIndex = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
      const endIndex = Math.min(totalItems, currentPage * pageSize);
      paginationInfo.textContent = `Hiển thị ${startIndex}-${endIndex} / ${totalItems} sản phẩm`;

      const makePageItem = (label, page, disabled = false, active = false) => `
        <li class="page-item ${disabled ? 'disabled' : ''} ${active ? 'active' : ''}">
          <button class="page-link" data-page="${page}" ${disabled ? 'tabindex=\"-1\" aria-disabled=\"true\"' : ''}>${label}</button>
        </li>
      `;

      let html = '';
      html += makePageItem('‹', currentPage - 1, currentPage === 1);

      const maxButtons = 5;
      const start = Math.max(1, currentPage - Math.floor(maxButtons / 2));
      const end = Math.min(totalPages, start + maxButtons - 1);
      const adjustedStart = Math.max(1, end - maxButtons + 1);

      for (let i = adjustedStart; i <= end; i += 1) {
        html += makePageItem(i, i, false, i === currentPage);
      }

      html += makePageItem('›', currentPage + 1, currentPage === totalPages);
      paginationEl.innerHTML = html;
    }

    function applyFilter() {
      const keyword = searchInput.value.trim().toLowerCase();
      const filtered = keyword
        ? allProducts.filter((item) => String(item?.title ?? '').toLowerCase().includes(keyword))
        : allProducts;

      const sorted = [...filtered];
      if (sortField === 'title') {
        sorted.sort((a, b) => String(a?.title ?? '').localeCompare(String(b?.title ?? '')));
      } else if (sortField === 'price') {
        sorted.sort((a, b) => (Number(a?.price ?? 0) - Number(b?.price ?? 0)));
      }
      if (sortField && sortDir === 'desc') {
        sorted.reverse();
      }

      const pageSize = Number(pageSizeInput.value) || 20;
      const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
      currentPage = Math.min(currentPage, totalPages);

      const start = (currentPage - 1) * pageSize;
      const paged = sorted.slice(start, start + pageSize);
      viewProducts = paged;

      renderTable(paged);
      renderPagination(sorted.length, pageSize);
      setStatus('success', `Hiển thị ${paged.length}/${sorted.length} sản phẩm`);
    }

    async function loadProducts() {
      setStatus('secondary', 'Đang tải dữ liệu...');
      productsBody.innerHTML = '';

      try {
        const response = await fetch(`${API_URL}?offset=0&limit=200`);
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const data = await response.json();
        allProducts = Array.isArray(data) ? data : [];
        applyFilter();
      } catch (error) {
        setStatus('danger', `Lỗi tải dữ liệu: ${error.message}`);
      }
    }

    refreshBtn.addEventListener('click', loadProducts);
    searchInput.addEventListener('input', applyFilter);
    pageSizeInput.addEventListener('change', () => {
      currentPage = 1;
      applyFilter();
    });
    sortButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const field = btn.dataset.sort;
        if (sortField === field) {
          sortDir = sortDir === 'asc' ? 'desc' : 'asc';
        } else {
          sortField = field;
          sortDir = 'asc';
        }

        sortButtons.forEach((b) => {
          b.textContent = '↕';
        });
        btn.textContent = sortDir === 'asc' ? '↑' : '↓';

        currentPage = 1;
        applyFilter();
      });
    });
    paginationEl.addEventListener('click', (event) => {
      const target = event.target.closest('button[data-page]');
      if (!target) return;
      const page = Number(target.dataset.page);
      if (Number.isNaN(page) || page < 1) return;
      currentPage = page;
      applyFilter();
    });

    productsBody.addEventListener('click', (event) => {
      const row = event.target.closest('tr[data-id]');
      if (!row) return;
      const id = Number(row.dataset.id);
      const product = allProducts.find((item) => item.id === id);
      if (product) openProductModal(product);
    });

    function csvEscape(value) {
      if (value === null || value === undefined) return '';
      const str = String(value);
      if (/[",\n]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    }

    function exportCurrentView() {
      if (!viewProducts.length) {
        setStatus('warning', 'Không có dữ liệu để export');
        return;
      }

      const headers = ['id', 'title', 'price', 'category', 'images'];
      const rows = viewProducts.map((item) => {
        const images = Array.isArray(item?.images) ? item.images.join(' | ') : '';
        return [
          item?.id ?? '',
          item?.title ?? '',
          item?.price ?? '',
          item?.category?.name ?? '',
          images
        ].map(csvEscape).join(',');
      });

      const csvContent = [headers.join(','), ...rows].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `products_page_${currentPage}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    }

    exportBtn.addEventListener('click', exportCurrentView);
    createBtn.addEventListener('click', () => {
      createTitleInput.value = '';
      createPriceInput.value = '';
      createDescriptionInput.value = '';
      createImagesInput.value = '';
      if (!allCategories.length) {
        loadCategories();
      } else {
        createCategorySelect.value = allCategories[0]?.id ?? '';
      }
      createStatus.textContent = '';
      createModal.show();
    });

    async function saveProductChanges() {
      if (!currentProduct) return;
      const payload = {};

      const title = modalTitleInput.value.trim();
      const price = Number(modalPriceInput.value);
      const description = modalDescriptionInput.value.trim();
      const imagesInput = modalImagesInput.value.trim();
      const categoryId = Number(modalCategoryInput.value);

      if (title) payload.title = title;
      if (!Number.isNaN(price)) payload.price = price;
      if (description) payload.description = description;
      if (imagesInput) {
        payload.images = imagesInput.split(',').map((item) => item.trim()).filter(Boolean);
      }
      if (!Number.isNaN(categoryId) && categoryId > 0) payload.categoryId = categoryId;

      if (!Object.keys(payload).length) {
        modalStatus.textContent = 'Vui lòng nhập ít nhất một thay đổi.';
        return;
      }

      modalStatus.textContent = 'Đang cập nhật...';
      modalSaveBtn.disabled = true;

      try {
        const response = await fetch(`${API_URL}/${currentProduct.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const updated = await response.json();
        allProducts = allProducts.map((item) => (item.id === updated.id ? { ...item, ...updated } : item));
        currentProduct = allProducts.find((item) => item.id === updated.id) || updated;
        fillModal(currentProduct);
        applyFilter();
        modalStatus.textContent = 'Cập nhật thành công.';
      } catch (error) {
        modalStatus.textContent = `Cập nhật thất bại: ${error.message}`;
      } finally {
        modalSaveBtn.disabled = false;
      }
    }

    modalSaveBtn.addEventListener('click', saveProductChanges);

    async function createProduct() {
      const title = createTitleInput.value.trim();
      const price = Number(createPriceInput.value);
      const description = createDescriptionInput.value.trim();
      const imagesInput = createImagesInput.value.trim();
      const categoryId = Number(createCategorySelect.value);

      if (!title || Number.isNaN(price) || !description || !categoryId) {
        createStatus.textContent = 'Vui lòng nhập đầy đủ Title, Price, Description, Category.';
        return;
      }

      const payload = {
        title,
        price,
        description,
        categoryId,
        images: imagesInput
          ? imagesInput.split(',').map((item) => item.trim()).filter(Boolean)
          : []
      };

      createStatus.textContent = 'Đang tạo sản phẩm...';
      createSaveBtn.disabled = true;

      try {
        const response = await fetch(`${API_URL}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (!response.ok) {
          let detail = '';
          try {
            const errData = await response.json();
            detail = errData?.message ? ` - ${errData.message}` : '';
          } catch (e) {
            // ignore parse errors
          }
          throw new Error(`HTTP ${response.status}${detail}`);
        }

        const created = await response.json();
        allProducts = [created, ...allProducts];
        currentPage = 1;
        applyFilter();
        createStatus.textContent = 'Tạo sản phẩm thành công.';
        createModal.hide();
      } catch (error) {
        createStatus.textContent = `Tạo thất bại: ${error.message}`;
      } finally {
        createSaveBtn.disabled = false;
      }
    }

    createSaveBtn.addEventListener('click', createProduct);

    function renderCategoryOptions(categories) {
      if (!categories.length) {
        createCategorySelect.innerHTML = '<option value="">Không có category</option>';
        return;
      }
      createCategorySelect.innerHTML = categories
        .map((cat) => `<option value="${cat.id}">${escapeHtml(cat.name)}</option>`)
        .join('');
      createCategorySelect.value = categories[0]?.id ?? '';
    }

    async function loadCategories() {
      try {
        const response = await fetch('https://api.escuelajs.co/api/v1/categories');
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const data = await response.json();
        allCategories = Array.isArray(data) ? data : [];
        renderCategoryOptions(allCategories);
      } catch (error) {
        createCategorySelect.innerHTML = '<option value="">Không tải được categories</option>';
        console.error(error);
      }
    }
    loadProducts();
