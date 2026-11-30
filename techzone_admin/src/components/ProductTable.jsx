import {categoryNames} from '../data/sample.js';

export default function ProductTable({products, categories = []}) {
    const getCategoryName = (id) => categories.find((category) => category.id === id)?.name || categoryNames[id] || id;

    return (
        <table cellSpacing={0} cellPadding={10}>
            <thead>
            <tr>
                <th>Tên</th>
                <th>SKU</th>
                <th>Danh mục</th>
                <th>Giá</th>
                <th>Tồn kho</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
            </tr>
            </thead>
            <tbody>
            {products.map((item) => (
                <tr key={item.id} data-testid="product-row">
                    <td>{item.name}</td>
                    <td>{item.sku}</td>
                    <td>{getCategoryName(item.category)}</td>
                    <td>{Number(item.price).toLocaleString('vi-VN')} ₫</td>
                    <td>{item.stock}</td>
                    <td>
              <span className={`status ${item.status}`} data-testid="product-status">
                {item.status === 'active' ? 'Đang kinh doanh' : 'Ngừng kinh doanh'}
              </span>
                    </td>
                    <td>
                        <button className="edit" type="button">Sửa</button>
                        <button className="delete" type="button">Xoá</button>
                    </td>
                </tr>
            ))}
            </tbody>
        </table>
    );
}