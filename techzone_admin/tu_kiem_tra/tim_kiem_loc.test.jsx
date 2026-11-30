import {act, cleanup, fireEvent, render, screen, waitFor} from '@testing-library/react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {MemoryRouter, useLocation, useNavigate} from 'react-router-dom';
import App from '../src/App.jsx';
import api from '../src/api/axiosClient.js';

vi.mock('../src/api/axiosClient.js', () => ({default: {get: vi.fn()}}));

const categories = [
    {id: 'phone', name: 'Điện thoại'},
    {id: 'laptop', name: 'Laptop'},
];
const product = {
    id: 1,
    name: 'Điện thoại Zen X1',
    sku: 'PHON-001',
    category: 'phone',
    price: 7490000,
    stock: 35,
    status: 'active',
};
const products = Array.from({length: 12}, (_, index) => ({
    ...product,
    id: index + 1,
    name: index === 0 ? product.name : `${product.name} ${index + 1}`,
}));

function LocationProbe() {
    const location = useLocation();
    const navigate = useNavigate();
    return (
        <div>
            <div data-testid="location">{location.pathname}{location.search}</div>
            <button type="button" onClick={() => navigate(-1)}>Lịch sử trước</button>
            <button type="button" onClick={() => navigate(1)}>Lịch sử sau</button>
        </div>
    );
}

function renderApp(initialEntry = '/') {
    return render(
        <MemoryRouter initialEntries={[initialEntry]}>
            <App/>
            <LocationProbe/>
        </MemoryRouter>,
    );
}

function productRequests() {
    return api.get.mock.calls.filter(([path]) => path === '/products');
}

async function waitForInitialLoad() {
    await waitFor(() => expect(productRequests().length).toBeGreaterThan(0));
    await screen.findByText('Điện thoại Zen X1');
}

beforeEach(() => {
    api.get.mockReset();
    api.get.mockImplementation((path, options = {}) => {
        if (path === '/categories') return Promise.resolve({data: categories});
        const {page: requestedPage, q} = options.params;
        const pageProducts = products.map((item, index) => ({
            ...item,
            id: (requestedPage - 1) * 12 + index + 1,
            name: q ? `${q} result ${index + 1}` : item.name,
        }));
        return Promise.resolve({
            data: {
                data: pageProducts,
                total: 120,
            },
        });
    });
});

afterEach(() => {
    cleanup();
    vi.useRealTimers();
});

describe('Mục 4.3.1 – tìm kiếm và lọc', () => {
    it('debounces gõ nhanh và gửi từ khóa tên/SKU qua tham số q', async () => {
        renderApp('/products?category=phone&status=active&page=4');
        await waitForInitialLoad();
        const baselineCount = productRequests().length;
        vi.useFakeTimers();

        fireEvent.change(screen.getByRole('searchbox'), {target: {value: 'd'}});
        fireEvent.change(screen.getByRole('searchbox'), {target: {value: 'di'}});
        fireEvent.change(screen.getByRole('searchbox'), {target: {value: 'dien'}});
        await act(async () => {
            await vi.advanceTimersByTimeAsync(299);
        });
        expect(productRequests().length).toBe(baselineCount);
        await act(async () => {
            await vi.advanceTimersByTimeAsync(1);
        });
        expect(productRequests().at(-1)[1].params.q).toBe('dien');
        expect(productRequests().at(-1)[1].params).toMatchObject({
            category: 'phone',
            status: 'active',
            page: 1,
        });
        expect(screen.getByTestId('location').textContent).toContain('category=phone');
        expect(screen.getByTestId('location').textContent).toContain('status=active');
        expect(screen.getByTestId('location').textContent).toContain('page=1');
        expect(productRequests().filter(([, options]) => options.params.q === 'dien')).toHaveLength(1);

        vi.useRealTimers();
        fireEvent.change(screen.getByRole('searchbox'), {target: {value: 'PHON-001'}});
        await act(async () => {
            await new Promise((resolve) => window.setTimeout(resolve, 350));
        });
        expect(productRequests().at(-1)[1].params.q).toBe('PHON-001');
    });

    it('tải danh mục và đưa trang về 1 khi đổi danh mục hoặc trạng thái', async () => {
        renderApp('/products?page=3');
        await waitForInitialLoad();
        expect(screen.getByLabelText('Danh mục').querySelector('option[value="phone"]')).toBeTruthy();

        fireEvent.change(screen.getByLabelText('Danh mục'), {target: {value: 'phone'}});
        await waitFor(() => expect(productRequests().at(-1)[1].params).toMatchObject({category: 'phone', page: 1}));

        fireEvent.change(screen.getByLabelText('Trạng thái'), {target: {value: 'inactive'}});
        await waitFor(() => expect(productRequests().at(-1)[1].params).toMatchObject({
            category: 'phone',
            status: 'inactive',
            page: 1,
        }));
        expect(screen.getByTestId('location').textContent).toContain('category=phone');
        expect(screen.getByTestId('location').textContent).toContain('status=inactive');
        expect(screen.getByTestId('location').textContent).toContain('page=1');
        expect(screen.getByLabelText('Trạng thái').textContent).toContain('Đang kinh doanh');
        expect(screen.getByLabelText('Trạng thái').textContent).toContain('Ngừng kinh doanh');
    });

    it('xử lý từ khóa chỉ có khoảng trắng như từ khóa rỗng', async () => {
        renderApp();
        await waitForInitialLoad();
        fireEvent.change(screen.getByRole('searchbox'), {target: {value: '   '}});
        await act(async () => {
            await new Promise((resolve) => window.setTimeout(resolve, 350));
        });
        await waitFor(() => expect(productRequests().at(-1)[1].params.q).toBeUndefined());
        expect(screen.getByTestId('location').textContent).not.toContain('q=');
    });

    it('chuẩn hóa page=-3 thành trang 1 và page=999 thành trang cuối theo total', async () => {
        renderApp('/products?page=-3');
        await waitForInitialLoad();
        await waitFor(() => expect(screen.getByTestId('location').textContent).toContain('page=1'));
        expect(productRequests()[0][1].params.page).toBe(1);
        expect(productRequests().filter(([, options]) => options.params.page === 1)).toHaveLength(1);

        cleanup();
        api.get.mockClear();
        renderApp('/products?page=999');
        await waitFor(() => expect(productRequests().at(-1)[1].params.page).toBe(10));
        await waitFor(() => expect(screen.getByTestId('location').textContent).toContain('page=10'));
        expect(await screen.findByText('Điện thoại Zen X1')).toBeTruthy();
    });

    it('hiển thị 12 sản phẩm, giữ bộ lọc khi đổi trang và đồng bộ Back/Forward', async () => {
        renderApp('/products?q=laptop&category=laptop&status=active&page=2');
        await screen.findByText('laptop result 1');
        await screen.findByRole('option', {name: 'Laptop'});
        expect(screen.getByRole('searchbox').value).toBe('laptop');
        expect(screen.getByLabelText('Danh mục').value).toBe('laptop');
        expect(screen.getByLabelText('Trạng thái').value).toBe('active');
        expect(screen.getByText('2 / 10')).toBeTruthy();
        expect(screen.getAllByTestId('product-row')).toHaveLength(12);
        expect(screen.getByRole('button', {name: 'Trước'}).disabled).toBe(false);
        expect(screen.getByRole('button', {name: 'Sau'}).disabled).toBe(false);

        fireEvent.click(screen.getByRole('button', {name: 'Sau'}));
        await waitFor(() => expect(screen.getByTestId('location').textContent).toContain('page=3'));
        await screen.findByText('laptop result 1');
        expect(productRequests().at(-1)[1].params).toMatchObject({
            q: 'laptop',
            category: 'laptop',
            status: 'active',
            page: 3,
            limit: 12,
        });

        fireEvent.click(screen.getByRole('button', {name: 'Lịch sử trước'}));
        await waitFor(() => expect(screen.getByTestId('location').textContent).toContain('page=2'));
        await waitFor(() => expect(productRequests().at(-1)[1].params.page).toBe(2));
        fireEvent.click(screen.getByRole('button', {name: 'Lịch sử sau'}));
        await waitFor(() => expect(screen.getByTestId('location').textContent).toContain('page=3'));
        await waitFor(() => expect(productRequests().at(-1)[1].params.page).toBe(3));
    });

    it('mở trang cuối với 10 / 10 và khóa nút sang trang kế', async () => {
        renderApp('/products?page=10');
        await screen.findByText('Điện thoại Zen X1');
        expect(screen.getByText('10 / 10')).toBeTruthy();
        expect(screen.getByRole('button', {name: 'Sau'}).disabled).toBe(true);
        expect(screen.getByRole('button', {name: 'Trước'}).disabled).toBe(false);
        expect(productRequests().at(-1)[1].params.limit).toBe(12);
    });

    it('hiển thị đúng trạng thái đang tải, lỗi và danh sách rỗng', async () => {
        let rejectProducts;
        api.get.mockImplementation((path) => {
            if (path === '/categories') return Promise.resolve({data: categories});
            return new Promise((resolve, reject) => {
                rejectProducts = reject;
            });
        });
        renderApp();
        expect(screen.getByText('Đang tải sản phẩm...')).toBeTruthy();
        await waitFor(() => expect(typeof rejectProducts).toBe('function'));
        await act(async () => {
            rejectProducts(new Error('API unavailable'));
        });
        expect(await screen.findByRole('alert')).toHaveTextContent('API unavailable');

        cleanup();
        api.get.mockImplementation((path) => Promise.resolve({
            data: path === '/categories' ? categories : {data: [], total: 0},
        }));
        renderApp();
        expect(await screen.findByText('Không có sản phẩm phù hợp.')).toBeTruthy();
    });
});
