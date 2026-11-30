import {useEffect, useState} from 'react';
import api from '../api/axiosClient.js';

function getErrorMessage(error) {
    return error.response?.data?.message || error.message || 'Đã xảy ra lỗi khi tải dữ liệu';
}

export default function useProductSearch(params) {
    const [data, setData] = useState([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const controller = new AbortController();
        let active = true;

        async function load() {
            setLoading(true);
            setError('');
            try {
                const response = await api.get('/products', {
                    params,
                    signal: controller.signal,
                });
                if (!active) return;
                setData(response.data.data);
                setTotal(response.data.total);
            } catch (requestError) {
                if (!active || controller.signal.aborted || requestError.code === 'ERR_CANCELED') return;
                setError(getErrorMessage(requestError));
            } finally {
                if (active) setLoading(false);
            }
        }

        void load();
        return () => {
            active = false;
            controller.abort();
        };
    }, [params.q, params.category, params.status, params.page, params.limit]);

    return {data, total, loading, error};
}
