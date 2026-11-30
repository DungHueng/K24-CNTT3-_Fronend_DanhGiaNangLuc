import {useEffect, useState} from 'react';
import {useSearchParams} from 'react-router-dom';
import api from './api/axiosClient.js';
import ProductTable from './components/ProductTable.jsx';
import useProductSearch from './hooks/useProductSearch.js';

const PAGE_SIZE = 12;

function getValidPage(value) {
    const page = Number(value);
    return Number.isInteger(page) && page > 0 ? page : 1;
}

export default function App() {
    const [searchParams, setSearchParams] = useSearchParams();
    const query = (searchParams.get('q') || '').trim();
    const rawQuery = searchParams.get('q');
    const category = searchParams.get('category') || '';
    const status = searchParams.get('status') || '';
    const rawPage = searchParams.get('page');
    const page = getValidPage(rawPage);

    const [searchInput, setSearchInput] = useState(query);
    const [categories, setCategories] = useState([]);
    const [categoriesLoading, setCategoriesLoading] = useState(true);
    const [categoriesError, setCategoriesError] = useState('');
    const {
        data: products,
        total,
        loading,
        error,
    } = useProductSearch({
        q: query || undefined,
        category: category || undefined,
        status: status || undefined,
        page,
        limit: PAGE_SIZE,
    });

    useEffect(() => {
        setSearchInput(query);
    }, [query]);

    useEffect(() => {
        if (searchInput.trim() === query) return undefined;

        const timer = window.setTimeout(() => {
            const normalizedQuery = searchInput.trim();
            setSearchParams((current) => {
                const next = new URLSearchParams(current);
                if (normalizedQuery) next.set('q', normalizedQuery);
                else next.delete('q');
                next.set('page', '1');
                return next;
            });
        }, 300);

        return () => window.clearTimeout(timer);
    }, [searchInput, query, setSearchParams]);

    useEffect(() => {
        const queryNeedsNormalization = rawQuery !== null && rawQuery !== query;
        const pageNeedsNormalization = rawPage !== String(page);
        if (!queryNeedsNormalization && !pageNeedsNormalization) return;

        const next = new URLSearchParams(searchParams);
        if (queryNeedsNormalization) {
            if (query) next.set('q', query);
            else next.delete('q');
        }
        if (pageNeedsNormalization) next.set('page', String(page));
        setSearchParams(next, {replace: true});
    }, [page, query, rawPage, rawQuery, searchParams, setSearchParams]);

    useEffect(() => {
        const controller = new AbortController();
        let active = true;

        async function loadCategories() {
            setCategoriesLoading(true);
            setCategoriesError('');
            try {
                const response = await api.get('/categories', {signal: controller.signal});
                if (active) setCategories(response.data);
            } catch (requestError) {
                if (active && !controller.signal.aborted && requestError.code !== 'ERR_CANCELED') {
                    setCategoriesError(requestError.response?.data?.message || requestError.message);
                }
            } finally {
                if (active) setCategoriesLoading(false);
            }
        }

        void loadCategories();
        return () => {
            active = false;
            controller.abort();
        };
    }, []);

    useEffect(() => {
        const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
        if (loading || error || page <= pageCount) return;

        setSearchParams((current) => {
            const next = new URLSearchParams(current);
            next.set('page', String(pageCount));
            return next;
        }, {replace: true});
    }, [total, loading, error, page, setSearchParams]);

    function updateFilters(updates) {
        const next = new URLSearchParams(searchParams);
        Object.entries(updates).forEach(([key, value]) => {
            if (value) next.set(key, String(value));
            else next.delete(key);
        });
        next.set('page', '1');
        setSearchParams(next);
    }

    function changePage(nextPage) {
        const next = new URLSearchParams(searchParams);
        next.set('page', String(nextPage));
        setSearchParams(next);
    }

    const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

    return (
        <div>
            <header className="header">TechZone Admin</header>
            <main className="content">
                <div className="title">
                    <h1>Sản phẩm</h1>
                    <button className="add-btn" type="button">Thêm sản phẩm</button>
                </div>

                <section className="filters" aria-label="Tìm kiếm và lọc sản phẩm">
                    <label>
                        Tìm kiếm
                        <input
                            id="search-input"
                            type="search"
                            value={searchInput}
                            placeholder="Tên sản phẩm hoặc SKU"
                            onChange={(event) => setSearchInput(event.target.value)}
                        />
                    </label>
                    <label>
                        Danh mục
                        <select
                            id="category-filter"
                            value={category}
                            onChange={(event) => updateFilters({category: event.target.value})}
                            disabled={categoriesLoading}
                        >
                            <option value="">Tất cả</option>
                            {categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                        </select>
                    </label>
                    <label>
                        Trạng thái
                        <select
                            id="status-filter"
                            value={status}
                            onChange={(event) => updateFilters({status: event.target.value})}
                        >
                            <option value="">Tất cả</option>
                            <option value="active">Đang kinh doanh</option>
                            <option value="inactive">Ngừng kinh doanh</option>
                        </select>
                    </label>
                </section>
                {categoriesError &&
                    <p className="error-message" role="alert">Không tải được danh mục: {categoriesError}</p>}

                <div className="main-table">
                    {loading || (!error && page > Math.max(1, Math.ceil(total / PAGE_SIZE))) ? (
                        <p role="status">Đang tải sản phẩm...</p>
                    ) : error ? (
                        <p className="error-message" role="alert">Không tải được sản phẩm: {error}</p>
                    ) : products.length === 0 ? (
                        <p role="status">Không có sản phẩm phù hợp.</p>
                    ) : (
                        <ProductTable products={products} categories={categories}/>
                    )}
                </div>

                <nav className="pagination" aria-label="Phân trang sản phẩm">
                    <span>{total === 0 ? '0 sản phẩm' : `${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, total)} / ${total} sản phẩm`}</span>
                    <button id="page-prev" type="button" onClick={() => changePage(page - 1)}
                            disabled={page <= 1 || loading}>Trước
                    </button>
                    <span id="page-current">{page} / {pageCount}</span>
                    <button id="page-next" type="button" onClick={() => changePage(page + 1)}
                            disabled={page >= pageCount || loading}>Sau
                    </button>
                </nav>
            </main>
        </div>
    );
}
