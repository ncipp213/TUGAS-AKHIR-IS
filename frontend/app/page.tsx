"use client";

import { useState } from "react";
import Link from "next/link";

const defaultProducts = [
  { id: 1, name: "Nike P6000", brand: "Nike", price: 1250000, stock: 12, image: "https://i.pinimg.com/1200x/c8/67/70/c86770c5f28ba9c876fe5f832b2b023c.jpg", description: "Nike P6000 White Metallic Silver memiliki desain retro sporty." },
  { id: 2, name: "New Balance 740", brand: "New Balance", price: 1700000, stock: 8, image: "https://i.pinimg.com/1200x/75/a7/69/75a769ec12168796a7d352936a027616.jpg", description: "New Balance 740 Grey White memiliki desain retro yang nyaman." },
  { id: 3, name: "XT-6 GTX Sneaker in Black/Silver", brand: "Salomon Advanced", price: 4550000, stock: 10, image: "https://i.pinimg.com/1200x/d8/11/59/d81159a830971e22e5b9ead82838cb9c.jpg", description: "Salomon XT-Whisper Gore-Tex memiliki desain sporty tahan air." },
  { id: 4, name: "Puma Speedcat", brand: "Puma", price: 1899000, stock: 7, image: "https://i.pinimg.com/1200x/12/80/30/12803019471534be38fa3c27fc630008.jpg", description: "Puma Speedcat Ballet Metallic dengan tali elastis yang nyaman." },
  { id: 5, name: "Adidas Gazelle", brand: "Adidas", price: 2100000, stock: 5, image: "https://i.pinimg.com/736x/48/b5/39/48b539cae15ed9838fd4b2cb0c8be976.jpg", description: "Adidas Gazelle Shadow Brown bahan suede elegan." },
  { id: 6, name: "New Balance 740", brand: "New Balance", price: 2350000, stock: 6, image: "https://i.pinimg.com/736x/49/ee/d9/49eed9cf57dfdd4adc65067a5c3ac105.jpg", description: "New Balance 740 Grey White edisi khusus." },
  { id: 7, name: "Adidas Samba", brand: "Adidas Samba", price: 1699000, stock: 9, image: "https://i.pinimg.com/1200x/86/97/23/869723e339ef3f7bb2b4e9d204430432.jpg", description: "Adidas Samba desain klasik retro." },
];

export default function UserPage() {
  const [products, setProducts] = useState(defaultProducts);
  const [activeCategory, setActiveCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  
  // State untuk Modal
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [orderQuantity, setOrderQuantity] = useState(1);
  const [customerForm, setCustomerForm] = useState({ name: "", phone: "", size: "", address: "" });

  const formatRupiah = (value: number) => {
    return new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);
  };

  const filteredProducts = products.filter((p) => {
    const matchBrand = activeCategory === "All" || p.brand === activeCategory || (activeCategory === "Adidas" && p.brand === "Adidas Samba");
    const matchSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || p.brand.toLowerCase().includes(searchQuery.toLowerCase());
    return matchBrand && matchSearch;
  });

  const handleFilterBrand = (brand: string) => {
    setActiveCategory(brand);
    setSearchQuery("");
    document.getElementById("rekomendasi")?.scrollIntoView({ behavior: "smooth" });
  };

  const handleOrderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    if (orderQuantity > selectedProduct.stock) {
      alert("Jumlah melebihi stok!");
      return;
    }

    const updatedProducts = products.map(p => p.id === selectedProduct.id ? { ...p, stock: p.stock - orderQuantity } : p);
    setProducts(updatedProducts);

    alert(`PESANAN BERHASIL DICATAT!\n\nProduk: ${selectedProduct.name}\nJumlah: ${orderQuantity}\nTotal: ${formatRupiah(selectedProduct.price * orderQuantity)}`);
    setIsOrderModalOpen(false);
    setSelectedProduct(null);
  };

  return (
      <div className="userpage-wrapper">
    <>
      {/* NAVBAR */}
      <header className="navbar">
        <a href="#home" className="logo">
          <span className="logo-icon">K</span>
          KICK<span className="logo-green">S</span>VAULT
        </a>

        <nav className="nav-menu">
          <a href="#home" className="active">HOME</a>
          <a href="#katalog">CATALOG</a>
          <a href="#contact">CONTACT</a>
        </nav>

        {/* LOGIN DROPDOWN YANG KITA BUAT */}
        <div className="login-dropdown-wrapper">
          <button className="login-btn" onClick={() => setIsDropdownOpen(!isDropdownOpen)}>
            LOGIN ↗
          </button>
          {isDropdownOpen && (
            <div className="dropdown-menu">
              <Link href="/login?role=admin">Admin</Link>
              <Link href="/login?role=user">User</Link>
            </div>
          )}
        </div>
      </header>

      <main>
        {/* HERO */}
        <section className="hero" id="home">
          <div className="hero-content">
            <p className="hero-label"><span></span> INDEPENDENT FOOTWEAR / 2026</p>
            <h1>MOVE<br />DIFFER<span>ENT.</span></h1>
            <div className="green-line"></div>
            <p className="hero-description">
              Curated kicks for the restless. The rare, the real, the ones that make ordinary streets feel like a runway.
            </p>
            <a href="#katalog" className="explore-btn">EXPLORE COLLECTION <span>↗</span></a>
          </div>
          <div className="hero-visual">
            <div className="hero-image">
              <img src="https://i.pinimg.com/736x/b1/f5/6d/b1f56de0f2609acd79b68ef7dacb8e04.jpg" alt="Nike P6000" />
            </div>
            <div className="image-caption">
              <span>01</span> FEATURED COLLECTION / 2026
            </div>
          </div>
        </section>

        {/* BRAND STRIP */}
        <section className="brand-strip">
          <span>NIKE</span>
          <span>NEW BALANCE</span>
          <span>SALOMON ADVANCED</span>
          <span>ADIDAS</span>
          <span>YOUR STYLE, YOUR RULES.</span>
        </section>

        {/* CATALOG */}
        <section className="catalog" id="katalog">
          <div className="catalog-top">
            <div>
              <p className="section-label">DISCOVER YOUR STYLE / 2026</p>
              <h2>SHOP BY <span>BRAND.</span></h2>
            </div>
            <div className="catalog-search">
              <span>⌕</span>
              <input type="text" placeholder="Search products and brands..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
            </div>
          </div>

          <div className="catalog-meta">
            <div className="breadcrumb"><a href="#home">Home</a> / <span>Brand Collection</span></div>
            <span>{filteredProducts.length} PRODUCTS</span>
          </div>

          <div className="brand-grid">
            <button className={`brand-tile ${activeCategory === 'All' ? 'active' : ''}`} onClick={() => handleFilterBrand('All')}>
              <span className="brand-text">ALL COLLECTION</span><b>VIEW ALL ↗</b>
            </button>
            <button className={`brand-tile ${activeCategory === 'Nike' ? 'active' : ''}`} onClick={() => handleFilterBrand('Nike')}>
              <img src="https://cdn.simpleicons.org/nike/FFFFFF" alt="Nike" className="brand-logo" /><b>SHOP NOW ↗</b>
            </button>
            <button className={`brand-tile ${activeCategory === 'New Balance' ? 'active' : ''}`} onClick={() => handleFilterBrand('New Balance')}>
              <img src="https://cdn.simpleicons.org/newbalance/FFFFFF" alt="New Balance" className="brand-logo" /><b>SHOP NOW ↗</b>
            </button>
            <button className={`brand-tile ${activeCategory === 'Salomon Advanced' ? 'active' : ''}`} onClick={() => handleFilterBrand('Salomon Advanced')}>
              <img src="https://logos-world.net/wp-content/uploads/2023/01/Salomon-Logo-2012.png" alt="Salomon" className="brand-logo" /><b>SHOP NOW ↗</b>
            </button>
            <button className={`brand-tile ${activeCategory === 'Puma' ? 'active' : ''}`} onClick={() => handleFilterBrand('Puma')}>
              <img src="https://cdn.simpleicons.org/puma/FFFFFF" alt="Puma" className="brand-logo" /><b>SHOP NOW ↗</b>
            </button>
            <button className={`brand-tile ${activeCategory === 'Adidas' ? 'active' : ''}`} onClick={() => handleFilterBrand('Adidas')}>
              <img src="https://cdn.simpleicons.org/adidas/FFFFFF" alt="Adidas" className="brand-logo" /><b>SHOP NOW ↗</b>
            </button>
            <button className={`brand-tile ${activeCategory === 'Adidas Samba' ? 'active' : ''}`} onClick={() => handleFilterBrand('Adidas Samba')}>
              <img src="https://cdn.simpleicons.org/adidas/FFFFFF" alt="Adidas Samba" className="brand-logo" /><span className="samba-text">SAMBA</span><b>SHOP NOW ↗</b>
            </button>
          </div>

          <div className="catalog-section" id="rekomendasi">
            <div className="catalog-section-heading">
              <div>
                <p className="section-label">HANDPICKED FOR YOU</p>
                <h2>RECOMMENDED <span>FOR YOU.</span></h2>
              </div>
              <button className="view-all" onClick={() => handleFilterBrand('All')}>VIEW ALL ↗</button>
            </div>

            {filteredProducts.length > 0 ? (
              <div className="product-grid">
                {filteredProducts.map((product, index) => (
                  <article className="product-card" key={product.id}>
                    <div className="product-image" onClick={() => setSelectedProduct(product)}>
                      <img src={product.image} alt={product.name} onError={(e: any) => e.target.src = 'https://placehold.co/600x450/191c18/b5f34d?text=KicksVault'} />
                      <span className="product-number">{String(index + 1).padStart(2, "0")}</span>
                      {index === 0 && <span className="product-tag">POPULAR</span>}
                      <button className="quick-view" onClick={(e) => { e.stopPropagation(); setSelectedProduct(product); }}>QUICK VIEW ↗</button>
                    </div>
                    <div className="product-info">
                      <p className="brand-name">{product.brand.toUpperCase()}</p>
                      <h3>{product.name}</h3>
                      <div className="product-price">{formatRupiah(product.price)}</div>
                      <div className="product-stock">
                        <span>{product.stock > 0 ? "● IN STOCK" : "● OUT OF STOCK"}</span>
                        <span>{product.stock} PAIRS</span>
                      </div>
                      <div className="product-actions">
                        <button className="order-btn" disabled={product.stock <= 0} onClick={() => { setSelectedProduct(product); setIsOrderModalOpen(true); setOrderQuantity(1); }}>
                          PESAN ↗
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="empty-state" style={{ display: "block" }}>
                <h3>PRODUCT NOT FOUND</h3>
                <p>Try another keyword or brand.</p>
              </div>
            )}
          </div>
        </section>

        {/* CONTACT SECTION */}
        <section className="contact-section" id="contact">
          <div className="contact-container">
            <div className="contact-form-wrapper">
              <p>Drop us a line</p>
              <form onSubmit={(e) => { e.preventDefault(); alert("Pesan terkirim (Demo)"); }}>
                <div className="form-group"><label>Your Name</label><input type="text" placeholder="What's your name?" required /></div>
                <div className="form-group"><label>Email Address</label><input type="email" placeholder="you@email.com" required /></div>
                <div className="form-group"><label>What can we help with?</label><textarea placeholder="Tell us everything..." required></textarea></div>
                <button type="submit" className="send-btn">SEND MESSAGE ↗</button>
              </form>
            </div>
            <div className="contact-info-wrapper">
              <p>Find the vault</p>
              <h3>Jl. Tentara Pelajar No. 2<br />UIN Salatiga, Salatiga</h3>
              <a href="https://maps.google.com/?q=UIN+Salatiga" target="_blank" rel="noreferrer" className="maps-link">Open in maps ↗</a>
              <div className="map-container">
                <iframe src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3956.1914325756865!2d110.50798771538088!3d-7.330770994708987!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e7a78f1d1f5cfc1%3A0xe5f3d4c1b3c7a3a0!2sUIN%20Salatiga!5e0!3m2!1sen!2sid!4v1633020000000!5m2!1sen!2sid" allowFullScreen loading="lazy"></iframe>
              </div>
              <div className="social-links">
                <a href="#" title="WhatsApp"><i className="fa-brands fa-whatsapp"></i></a>
                <a href="#" title="Instagram"><i className="fa-brands fa-instagram"></i></a>
                <a href="#" title="TikTok"><i className="fa-brands fa-tiktok"></i></a>
                <a href="#" title="Twitter / X"><i className="fa-brands fa-x-twitter"></i></a>
              </div>
            </div>
          </div>
        </section>

        {/* BANNER */}
        <section className="bottom-banner">
          <div>
            <p>YOUR STYLE STARTS HERE</p>
            <h2>DON'T FOLLOW.<br /><span>MAKE YOUR MOVE.</span></h2>
          </div>
          <a href="#rekomendasi">DISCOVER MORE ↗</a>
        </section>
      </main>

      {/* FOOTER */}
      <footer id="footer">
        <a href="#home" className="logo"><span className="logo-icon">K</span>KICK<span className="logo-green">S</span>VAULT</a>
        <p>MOVE DIFFERENT. © 2026 KicksVault.</p>
        <a href="#home" className="back-top">BACK TO TOP ↑</a>
      </footer>

      {/* MODAL DETAIL PRODUK */}
      {selectedProduct && !isOrderModalOpen && (
        <div className="modal">
          <div className="modal-content detail-modal">
            <button className="close-btn" onClick={() => setSelectedProduct(null)}>×</button>
            <div id="detailContent">
              <img className="detail-image" src={selectedProduct.image} alt={selectedProduct.name} />
              <div className="detail-info">
                <p className="brand-name">{selectedProduct.brand.toUpperCase()}</p>
                <h2>{selectedProduct.name}</h2>
                <h3 className="detail-price">{formatRupiah(selectedProduct.price)}</h3>
                <p className="detail-description">{selectedProduct.description}</p>
                <p className="detail-stock">STOCK AVAILABLE: {selectedProduct.stock} PAIRS</p>
                <button className="submit-btn" disabled={selectedProduct.stock <= 0} onClick={() => setIsOrderModalOpen(true)}>
                  PESAN SEKARANG ↗
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL ORDER */}
      {selectedProduct && isOrderModalOpen && (
        <div className="modal">
          <div className="modal-content form-modal">
            <button className="close-btn" onClick={() => { setIsOrderModalOpen(false); setSelectedProduct(null); }}>×</button>
            <p className="brand-name">KICKSVAULT ORDER</p>
            <h2>PLACE YOUR ORDER.</h2>
            <div className="order-product">
              <img src={selectedProduct.image} alt={selectedProduct.name} />
              <div>
                <strong>{selectedProduct.name}</strong>
                <span>{formatRupiah(selectedProduct.price)}</span>
                <small>Stock: {selectedProduct.stock}</small>
              </div>
            </div>
            
            <form onSubmit={handleOrderSubmit}>
              <label>Full Name</label>
              <input type="text" placeholder="Your name" value={customerForm.name} onChange={(e) => setCustomerForm({...customerForm, name: e.target.value})} required />
              <label>Phone Number</label>
              <input type="tel" placeholder="08xxxxxxxxxx" value={customerForm.phone} onChange={(e) => setCustomerForm({...customerForm, phone: e.target.value})} required />
              <label>Shoe Size</label>
              <select value={customerForm.size} onChange={(e) => setCustomerForm({...customerForm, size: e.target.value})} required>
                <option value="">Choose size</option>
                {[38, 39, 40, 41, 42, 43, 44, 45].map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <label>Quantity</label>
              <input type="number" min="1" max={selectedProduct.stock} value={orderQuantity} onChange={(e) => setOrderQuantity(Number(e.target.value))} required />
              <label>Delivery Address</label>
              <textarea placeholder="Complete address" value={customerForm.address} onChange={(e) => setCustomerForm({...customerForm, address: e.target.value})} required></textarea>
              
              <div className="order-total">
                <span>Total Payment</span>
                <strong>{formatRupiah(selectedProduct.price * orderQuantity)}</strong>
              </div>
              <button type="submit" className="submit-btn">CONFIRM ORDER ↗</button>
            </form>
          </div>
        </div>
      )}
    </>
    </div>
  );
}