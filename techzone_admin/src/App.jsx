// HOAN_THIEN: dựng bố cục trang và khai báo các route theo đề (Mục 4.1, 4.2, 4.3).
// Xoá đoạn return bên dưới khi bắt đầu làm bài.
import React from 'react';
import sample from "./data/sample.js";
export default function App() {
    return <div>
        <header className="header">TechZone Admin</header>
        <main className="title">
            <h1>Sản phẩm</h1>
            <button className="add-btn">Thêm sản phẩm</button>
        </main>
        <div className="main-table">
        <table cellSpacing={0} cellPadding={10}>
            <thead>
            <th>Tên</th>
            <th>SKU</th>
            <th>Danh mục</th>
            <th>Giá</th>
            <th>Tồn kho</th>
            <th>Trạng thái</th>
            <th>Thao tác</th>
            </thead>
            <tbody>
            {sample.map((item) => (
                <tr>
                    <td>{item.name}</td>
                    <td>{item.sku}</td>
                    <td>{item.category}</td>
                    <td>{item.price}</td>
                    <td>{item.stock}</td>
                    <td>
                        <span className={`status ${item.status}`}>
                            {item.status === "active" ? "Đang kinh doanh" : "Ngừng kinh doanh"}
                        </span></td>
                    <td>
                        <button className="edit">Sửa</button>
                        <button className="delete">Xoá</button>
                    </td>
                </tr>
            ))}
            </tbody>
        </table>
        </div>
    </div>;
}
