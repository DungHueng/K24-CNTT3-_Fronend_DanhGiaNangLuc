import {cleanup, fireEvent, render, screen, waitFor} from '@testing-library/react';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {useState} from 'react';
import api from '../src/api/axiosClient.js';
import useProductSearch from '../src/hooks/useProductSearch.js';

vi.mock('../src/api/axiosClient.js', () => ({default: {get: vi.fn()}}));

function SearchHookHarness() {
    const [query, setQuery] = useState('slow');
    const {data, loading, error} = useProductSearch({q: query, page: 1, limit: 12});

    return (
        <div>
            <button type="button" onClick={() => setQuery('latest')}>Tìm từ khóa mới</button>
            <div>{loading ? 'Đang tải' : 'Đã tải'}</div>
            {error && <p role="alert">{error}</p>}
            {data.map((item) => <p key={item.id}>{item.name}</p>)}
        </div>
    );
}

afterEach(() => {
    cleanup();
    vi.clearAllMocks();
});

describe('useProductSearch', () => {
    it('hủy request cũ, bỏ qua kết quả muộn và không hiện lỗi giả khi hủy', async () => {
        let resolveOldRequest;
        let oldSignal;
        api.get.mockImplementation((_path, {params, signal}) => {
            if (params.q === 'slow') {
                oldSignal = signal;
                return new Promise((resolve) => {
                    resolveOldRequest = resolve;
                });
            }
            return Promise.resolve({
                data: {data: [{id: 2, name: 'Kết quả mới nhất'}], total: 1},
            });
        });

        render(<SearchHookHarness/>);
        await waitFor(() => expect(typeof resolveOldRequest).toBe('function'));
        fireEvent.click(screen.getByRole('button', {name: 'Tìm từ khóa mới'}));

        expect(oldSignal.aborted).toBe(true);
        expect(await screen.findByText('Kết quả mới nhất')).toBeTruthy();
        resolveOldRequest({data: {data: [{id: 1, name: 'Kết quả cũ'}], total: 1}});
        await waitFor(() => expect(screen.queryByText('Kết quả cũ')).toBeNull());
        expect(screen.queryByRole('alert')).toBeNull();
    });

    it('bỏ qua lỗi hủy do AbortController phát ra', async () => {
        let oldSignal;
        api.get.mockImplementation((_path, {params, signal}) => {
            if (params.q === 'slow') {
                oldSignal = signal;
                return new Promise((_resolve, reject) => {
                    signal.addEventListener('abort', () => {
                        reject(Object.assign(new Error('canceled'), {code: 'ERR_CANCELED'}));
                    });
                });
            }
            return Promise.resolve({data: {data: [{id: 2, name: 'Kết quả mới'}], total: 1}});
        });

        render(<SearchHookHarness/>);
        await waitFor(() => expect(oldSignal).toBeTruthy());
        fireEvent.click(screen.getByRole('button', {name: 'Tìm từ khóa mới'}));
        expect(await screen.findByText('Kết quả mới')).toBeTruthy();
        expect(oldSignal.aborted).toBe(true);
        expect(screen.queryByRole('alert')).toBeNull();
    });
});
