const STORAGE_KEYS = { products: "gp_products", customers: "gp_customers", sales: "gp_sales" };
const $ = id => document.getElementById(id);
const money = value => new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" }).format(Number(value) || 0);
const load = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
    catch { return fallback; }
};

let products = load(STORAGE_KEYS.products, [
    { id: 1, name: "Mouse inalámbrico", category: "Accesorios", price: 45.90, stock: 18 },
    { id: 2, name: "Teclado mecánico", category: "Accesorios", price: 129.90, stock: 4 },
    { id: 3, name: "Audífonos Bluetooth", category: "Audio", price: 89.50, stock: 12 },
    { id: 4, name: "Memoria USB 32GB", category: "Almacenamiento", price: 25.00, stock: 3 }
]);

let customers = load(STORAGE_KEYS.customers, [
    { id: 1, name: "María Torres", email: "maria@email.com", phone: "987654321" },
    { id: 2, name: "Carlos Rojas", email: "carlos@email.com", phone: "912345678" }
]);

let sales = load(STORAGE_KEYS.sales, []);

function saveData() {
    localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(products));
    localStorage.setItem(STORAGE_KEYS.customers, JSON.stringify(customers));
    localStorage.setItem(STORAGE_KEYS.sales, JSON.stringify(sales));
}

function nextId(items) {
    return items.length ? Math.max(...items.map(item => item.id)) + 1 : 1;
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[char]));
}

function notify(message) {
    const toast = $("toast");
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(notify.timer);
    notify.timer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function showPage(page) {
    document.querySelectorAll(".page").forEach(section => section.classList.toggle("active", section.id === page));
    document.querySelectorAll(".nav-link").forEach(button => button.classList.toggle("active", button.dataset.page === page));
    const titles = {
        dashboard: "Panel principal",
        products: "Productos",
        sales: "Registrar venta",
        history: "Historial de ventas",
        customers: "Clientes"
    };
    $("page-title").textContent = titles[page] || "GestiónPro";
    renderAll();
}

document.querySelectorAll(".nav-link").forEach(button => {
    button.addEventListener("click", () => showPage(button.dataset.page));
});

document.querySelectorAll("[data-go]").forEach(button => {
    button.addEventListener("click", () => showPage(button.dataset.go));
});

document.querySelectorAll("[data-close]").forEach(button => {
    button.addEventListener("click", () => $(button.dataset.close).close());
});

function renderDashboard() {
    $("stat-products").textContent = products.length;
    $("stat-stock").textContent = products.reduce((sum, p) => sum + Number(p.stock), 0);
    $("stat-sales").textContent = money(sales.reduce((sum, sale) => sum + sale.total, 0));
    $("stat-customers").textContent = customers.length;

    const low = products.filter(p => p.stock <= 5);
    $("low-stock-table").innerHTML = low.length
        ? low.map(p => `
            <tr>
                <td class="product-name">${escapeHTML(p.name)}</td>
                <td>${escapeHTML(p.category)}</td>
                <td>${p.stock}</td>
                <td><span class="pill low">Stock bajo</span></td>
            </tr>
        `).join("")
        : `<tr><td colspan="4" class="empty">No hay productos con stock bajo.</td></tr>`;
}

function renderProducts() {
    const term = $("product-search").value.toLowerCase();
    const filtered = products.filter(p => `${p.name} ${p.category}`.toLowerCase().includes(term));
    $("product-count").textContent = `${filtered.length} producto(s)`;

    $("products-table").innerHTML = filtered.length
        ? filtered.map(p => `
            <tr>
                <td>
                    <span class="product-name">${escapeHTML(p.name)}</span>
                    <span class="subtext">Código #${p.id}</span>
                </td>
                <td>${escapeHTML(p.category)}</td>
                <td>${money(p.price)}</td>
                <td><span class="pill ${p.stock <= 5 ? "low" : "ok"}">${p.stock} unidades</span></td>
                <td>
                    <button class="action-btn" data-edit-product="${p.id}">Editar</button>
                    <button class="action-btn delete" data-delete-product="${p.id}">Eliminar</button>
                </td>
            </tr>
        `).join("")
        : `<tr><td colspan="5" class="empty">No se encontraron productos.</td></tr>`;

    document.querySelectorAll("[data-edit-product]").forEach(button => {
        button.addEventListener("click", () => editProduct(Number(button.dataset.editProduct)));
    });

    document.querySelectorAll("[data-delete-product]").forEach(button => {
        button.addEventListener("click", () => deleteProduct(Number(button.dataset.deleteProduct)));
    });
}

function renderCustomers() {
    $("customers-table").innerHTML = customers.length
        ? customers.map(c => `
            <tr>
                <td class="product-name">${escapeHTML(c.name)}</td>
                <td>${escapeHTML(c.email)}</td>
                <td>${escapeHTML(c.phone)}</td>
                <td><button class="action-btn delete" data-delete-customer="${c.id}">Eliminar</button></td>
            </tr>
        `).join("")
        : `<tr><td colspan="4" class="empty">Todavía no hay clientes registrados.</td></tr>`;

    document.querySelectorAll("[data-delete-customer]").forEach(button => {
        button.addEventListener("click", () => {
            const id = Number(button.dataset.deleteCustomer);
            if (!confirm("¿Eliminar este cliente?")) return;
            customers = customers.filter(c => c.id !== id);
            saveData();
            renderAll();
            notify("Cliente eliminado.");
        });
    });
}

function renderSales() {
    $("sales-table").innerHTML = sales.length
        ? [...sales].reverse().map((s, index) => `
            <tr>
                <td>#${sales.length - index}</td>
                <td>${new Date(s.date).toLocaleString("es-PE")}</td>
                <td>${escapeHTML(s.customerName)}</td>
                <td>${escapeHTML(s.productName)}</td>
                <td>${s.quantity}</td>
                <td class="product-name">${money(s.total)}</td>
            </tr>
        `).join("")
        : `<tr><td colspan="6" class="empty">Aún no se han registrado ventas.</td></tr>`;
}

function updateSaleOptions() {
    $("sale-customer").innerHTML = customers.length
        ? customers.map(c => `<option value="${c.id}">${escapeHTML(c.name)}</option>`).join("")
        : `<option value="">Registra primero un cliente</option>`;

    $("sale-product").innerHTML = products.filter(p => p.stock > 0)
        .map(p => `<option value="${p.id}">${escapeHTML(p.name)} — ${p.stock} disponibles</option>`)
        .join("") || `<option value="">No hay productos disponibles</option>`;

    updateSalePrice();
}

function updateSalePrice() {
    const product = products.find(p => p.id === Number($("sale-product").value));
    $("sale-price").value = product ? money(product.price) : "";
    const quantity = Math.max(0, Number($("sale-quantity").value) || 0);
    $("sale-total").textContent = money(product ? product.price * quantity : 0);
}

function renderAll() {
    renderDashboard();
    renderProducts();
    renderCustomers();
    renderSales();
    updateSaleOptions();
}

function editProduct(id) {
    const product = products.find(item => item.id === id);
    if (!product) return;

    $("product-dialog-title").textContent = "Editar producto";
    $("product-id").value = product.id;
    $("product-name").value = product.name;
    $("product-category").value = product.category;
    $("product-price").value = product.price;
    $("product-stock").value = product.stock;
    $("product-dialog").showModal();
}

function deleteProduct(id) {
    if (sales.some(sale => sale.productId === id)) {
        notify("No se puede eliminar: el producto tiene ventas registradas.");
        return;
    }

    if (!confirm("¿Seguro que deseas eliminar este producto?")) return;
    products = products.filter(product => product.id !== id);
    saveData();
    renderAll();
    notify("Producto eliminado.");
}

$("new-product-btn").addEventListener("click", () => {
    $("product-form").reset();
    $("product-id").value = "";
    $("product-dialog-title").textContent = "Nuevo producto";
    $("product-dialog").showModal();
});

$("product-form").addEventListener("submit", event => {
    event.preventDefault();

    const id = Number($("product-id").value);
    const data = {
        name: $("product-name").value.trim(),
        category: $("product-category").value.trim(),
        price: Number($("product-price").value),
        stock: Number($("product-stock").value)
    };

    if (!data.name || !data.category || data.price <= 0 || data.stock < 0) {
        return notify("Revisa los datos ingresados.");
    }

    if (id) {
        products = products.map(product => product.id === id ? { ...product, ...data } : product);
        notify("Producto actualizado.");
    } else {
        products.push({ id: nextId(products), ...data });
        notify("Producto registrado correctamente.");
    }

    saveData();
    $("product-dialog").close();
    renderAll();
});

$("product-search").addEventListener("input", renderProducts);

$("new-customer-btn").addEventListener("click", () => {
    $("customer-form").reset();
    $("customer-dialog").showModal();
});

$("customer-form").addEventListener("submit", event => {
    event.preventDefault();

    customers.push({
        id: nextId(customers),
        name: $("customer-name").value.trim(),
        email: $("customer-email").value.trim(),
        phone: $("customer-phone").value.trim()
    });

    saveData();
    $("customer-dialog").close();
    renderAll();
    notify("Cliente registrado correctamente.");
});

$("sale-product").addEventListener("change", updateSalePrice);
$("sale-quantity").addEventListener("input", updateSalePrice);

$("sale-form").addEventListener("submit", event => {
    event.preventDefault();

    const customer = customers.find(c => c.id === Number($("sale-customer").value));
    const product = products.find(p => p.id === Number($("sale-product").value));
    const quantity = Number($("sale-quantity").value);

    if (!customer || !product) {
        return notify("Registra un cliente y un producto con stock.");
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
        return notify("Ingresa una cantidad válida.");
    }

    if (quantity > product.stock) {
        return notify("No hay suficiente stock disponible.");
    }

    product.stock -= quantity;

    sales.push({
        id: nextId(sales),
        date: new Date().toISOString(),
        customerId: customer.id,
        customerName: customer.name,
        productId: product.id,
        productName: product.name,
        quantity: quantity,
        unitPrice: product.price,
        total: product.price * quantity
    });

    saveData();
    $("sale-quantity").value = 1;
    renderAll();
    notify("¡Venta registrada correctamente!");
});

renderAll();
