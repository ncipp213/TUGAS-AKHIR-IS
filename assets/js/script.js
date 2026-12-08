const defaultProducts = [
    {
        id: 1,
        name: "Nike P6000",
        brand: "Nike",
        price: 1250000,
        stock: 12,
        image: "https://i.pinimg.com/1200x/c8/67/70/c86770c5f28ba9c876fe5f832b2b023c.jpg",
        description: "Nike P6000 White Metallic Silver memiliki desain retro sporty dengan perpaduan warna putih dan silver, cocok untuk gaya sehari-hari."
    },
    {
        id: 2,
        name: "New Balance 740",
        brand: "New Balance",
        price: 1700000,
        stock: 8,
        image: "https://i.pinimg.com/1200x/75/a7/69/75a769ec12168796a7d352936a027616.jpg",
        description: "New Balance 740 Grey White memiliki desain retro dengan kombinasi warna abu-abu dan putih. Dilengkapi bahan mesh yang nyaman dan sol empuk untuk aktivitas sehari-hari."
    },
    {
        id: 3,
        name: "XT-6 GTX Sneaker in Black/Silver",
        brand: "Salomon Advanced",
        price: 4550000,
        stock: 10,
        image: "https://i.pinimg.com/1200x/d8/11/59/d81159a830971e22e5b9ead82838cb9c.jpg",
        description: "Salomon XT-Whisper Gore-Tex memiliki desain sporty dengan teknologi tahan air, cocok untuk aktivitas sehari-hari maupun outdoor."
    },
    {
        id: 4,
        name: "Puma Speedcat",
        brand: "Puma",
        price: 1899000,
        stock: 7,
        image: "https://i.pinimg.com/1200x/12/80/30/12803019471534be38fa3c27fc630008.jpg",
        description: "Puma Speedcat Ballet Metallic memiliki desain balet modern dengan bahan metallic silver, tali elastis yang nyaman, serta sol karet yang fleksibel dan tahan lama. Cocok untuk gaya kasual sehari-hari."
    },
    {
        id: 5,
        name: "Adidas Gazelle",
        brand: "Adidas",
        price: 2100000,
        stock: 5,
        image: "https://i.pinimg.com/736x/48/b5/39/48b539cae15ed9838fd4b2cb0c8be976.jpg",
        description: "Adidas Gazelle Shadow Brown memiliki desain klasik dengan bahan suede berwarna cokelat yang elegan. Cocok untuk gaya sehari-hari dengan tampilan retro dan sporty."
    },
    {
        id: 6,
        name: "New Balance 740",
        brand: "New Balance",
        price: 2350000,
        stock: 6,
        image: "https://i.pinimg.com/736x/49/ee/d9/49eed9cf57dfdd4adc65067a5c3ac105.jpg",
        description: "New Balance 740 Grey White memiliki desain retro dengan kombinasi warna abu-abu dan putih. Dilengkapi bahan mesh yang nyaman dan sol empuk untuk aktivitas sehari-hari."
    },
    {
        id: 7,
        name: "Adidas Samba",
        brand: "Adidas Samba",
        price: 1699000,
        stock: 9,
        image: "https://i.pinimg.com/1200x/86/97/23/869723e339ef3f7bb2b4e9d204430432.jpg",
        description: "Adidas Samba memiliki desain klasik bergaya retro dengan tampilan simpel dan sporty. Nyaman digunakan serta cocok dipadukan dengan berbagai outfit sehari-hari."
    }
];

let products = JSON.parse(localStorage.getItem("kicksvault_products")) || defaultProducts;
let activeCategory = "All";

function formatRupiah(value) {
    return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0
    }).format(value);
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function saveProducts() {
    localStorage.setItem("kicksvault_products", JSON.stringify(products));
}

function renderProducts() {
    const grid = document.getElementById("productGrid");
    const searchInput = document.getElementById("searchInput");
    if (!grid || !searchInput) return;

    const search = searchInput.value.toLowerCase();

    const filtered = products.filter(product => {
        const matchBrand =
            activeCategory === "All" ||
            product.brand === activeCategory ||
            (activeCategory === "Adidas" && product.brand === "Adidas Samba");

        const matchSearch =
            product.name.toLowerCase().includes(search) ||
            product.brand.toLowerCase().includes(search);

        return matchBrand && matchSearch;
    });

    grid.innerHTML = "";
    document.getElementById("productCount").textContent = `${filtered.length} PRODUCTS`;
    
    const emptyState = document.getElementById("emptyState");
    if (emptyState) {
        emptyState.style.display = filtered.length ? "none" : "block";
    }

    filtered.forEach((product, index) => {
        const card = document.createElement("article");
        card.className = "product-card";

        card.innerHTML = `
            <div class="product-image" onclick="showProduct(${product.id})">
                <img src="${escapeHTML(product.image)}"
                     alt="${escapeHTML(product.name)}"
                     onerror="this.src='https://placehold.co/600x450/191c18/b5f34d?text=KicksVault'">
                <span class="product-number">${String(index + 1).padStart(2, "0")}</span>
                ${index === 0 ? '<span class="product-tag">POPULAR</span>' : ''}
                <button class="quick-view" onclick="event.stopPropagation(); showProduct(${product.id})">
                    QUICK VIEW ↗
                </button>
            </div>

            <div class="product-info">
                <p class="brand-name">${escapeHTML(product.brand).toUpperCase()}</p>
                <h3>${escapeHTML(product.name)}</h3>
                <div class="product-price">${formatRupiah(product.price)}</div>

                <div class="product-stock">
                    <span>${product.stock > 0 ? "● IN STOCK" : "● OUT OF STOCK"}</span>
                    <span>${product.stock} PAIRS</span>
                </div>

                <div class="product-actions">
                    <button class="order-btn"
                        onclick="openOrder(${product.id})"
                        ${product.stock <= 0 ? "disabled" : ""}>
                        PESAN ↗
                    </button>
                </div>
            </div>
        `;

        grid.appendChild(card);
    });
}

function filterBrand(brand) {
    activeCategory = brand;
    const searchInput = document.getElementById("searchInput");
    if (searchInput) searchInput.value = "";

    document.querySelectorAll(".brand-tile").forEach(tile => {
        tile.classList.toggle("active", tile.dataset.brand === brand);
    });

    renderProducts();
    
    const rekomendasi = document.getElementById("rekomendasi");
    if (rekomendasi) {
        rekomendasi.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });
    }
}

function showProduct(id) {
    const product = products.find(item => item.id === id);
    if (!product) return;

    const detailContent = document.getElementById("detailContent");
    if (!detailContent) return;

    detailContent.innerHTML = `
        <img class="detail-image" src="${escapeHTML(product.image)}" alt="${escapeHTML(product.name)}">
        <div class="detail-info">
            <p class="brand-name">${escapeHTML(product.brand).toUpperCase()}</p>
            <h2>${escapeHTML(product.name)}</h2>
            <h3 class="detail-price">${formatRupiah(product.price)}</h3>
            <p class="detail-description">${escapeHTML(product.description)}</p>
            <p class="detail-stock">STOCK AVAILABLE: ${product.stock} PAIRS</p>
            <button class="submit-btn"
                onclick="closeModal('detailModal'); openOrder(${product.id})"
                ${product.stock <= 0 ? "disabled" : ""}>
                PESAN SEKARANG ↗
            </button>
        </div>
    `;

    openModal("detailModal");
}

function openOrder(id) {
    const product = products.find(item => item.id === id);
    if (!product || product.stock <= 0) return;

    const orderForm = document.getElementById("orderForm");
    if (orderForm) orderForm.reset();

    document.getElementById("orderProductId").value = product.id;
    document.getElementById("orderQuantity").value = 1;
    document.getElementById("orderQuantity").max = product.stock;

    document.getElementById("orderProduct").innerHTML = `
        <img src="${escapeHTML(product.image)}" alt="${escapeHTML(product.name)}">
        <div>
            <strong>${escapeHTML(product.name)}</strong>
            <span>${formatRupiah(product.price)}</span>
            <small>Stock: ${product.stock}</small>
        </div>
    `;

    updateOrderTotal();
    openModal("orderModal");
}

function updateOrderTotal() {
    const id = Number(document.getElementById("orderProductId").value);
    const quantity = Number(document.getElementById("orderQuantity").value);
    const product = products.find(item => item.id === id);
    if (!product) return;

    document.getElementById("orderTotal").textContent =
        formatRupiah(product.price * Math.max(0, quantity));
}

function openModal(id) {
    const modal = document.getElementById(id);
    if (modal) {
        modal.classList.add("show");
        document.body.style.overflow = "hidden";
    }
}

function closeModal(id) {
    const modal = document.getElementById(id);
    if (modal) {
        modal.classList.remove("show");
        document.body.style.overflow = "";
    }
}

function openLogin() {
    openModal("loginModal");
}

function closeLogin() {
    closeModal("loginModal");
}

function loginDemo(event) {
    event.preventDefault();
    alert("Login masih berupa tampilan demo.");
    closeLogin();
}

function sendMessage(event) {
    event.preventDefault();
    alert("Pesan Anda telah terkirim! (Demo)");
    event.target.reset();
}

// Event Listeners
document.addEventListener("DOMContentLoaded", () => {
    renderProducts();

    const searchInput = document.getElementById("searchInput");
    if (searchInput) {
        searchInput.addEventListener("input", renderProducts);
    }

    const orderQuantity = document.getElementById("orderQuantity");
    if (orderQuantity) {
        orderQuantity.addEventListener("input", updateOrderTotal);
    }

    const orderForm = document.getElementById("orderForm");
    if (orderForm) {
        orderForm.addEventListener("submit", function(event) {
            event.preventDefault();

            const id = Number(document.getElementById("orderProductId").value);
            const product = products.find(item => item.id === id);
            const quantity = Number(document.getElementById("orderQuantity").value);

            if (!product || quantity < 1 || quantity > product.stock) {
                alert("Jumlah pesanan tidak valid atau stok tidak mencukupi.");
                return;
            }

            const order = {
                product: product.name,
                brand: product.brand,
                price: product.price,
                quantity,
                size: document.getElementById("orderSize").value,
                customer: document.getElementById("customerName").value,
                phone: document.getElementById("customerPhone").value,
                address: document.getElementById("customerAddress").value,
                date: new Date().toLocaleString("id-ID")
            };

            const orders = JSON.parse(localStorage.getItem("kicksvault_orders")) || [];
            orders.push(order);
            localStorage.setItem("kicksvault_orders", JSON.stringify(orders));

            product.stock -= quantity;
            saveProducts();
            renderProducts();
            closeModal("orderModal");

            alert(
                "PESANAN BERHASIL DICATAT!\n\n" +
                "Produk: " + order.product +
                "\nUkuran: " + order.size +
                "\nJumlah: " + order.quantity +
                "\nTotal: " + formatRupiah(order.price * order.quantity) +
                "\n\nPesanan ini masih berupa demo."
            );
        });
    }

    document.querySelectorAll(".modal").forEach(modal => {
        modal.addEventListener("click", function(event) {
            if (event.target === modal) closeModal(modal.id);
        });
    });

    document.addEventListener("keydown", function(event) {
        if (event.key === "Escape") {
            document.querySelectorAll(".modal.show").forEach(modal => closeModal(modal.id));
        }
    });
});