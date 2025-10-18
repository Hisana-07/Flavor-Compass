import { GoogleGenAI } from "@google/genai";

const app = {
    // --- STATE ---
    data: {
        menu: [],
        workers: [],
        orders: [],
        reservations: [],
        cart: [],
    },
    genAI: null,

    // --- INITIALIZATION ---
    init() {
        this.loadData();
        const pageId = document.body.id;
        const page = document.body.dataset.page;
        
        switch (pageId) {
            case 'admin-page':
                this.initAdminPages(page);
                break;
            case 'worker-page':
                this.initWorkerPage();
                break;
            case 'user-page':
                this.initUserPages(page);
                break;
        }
    },

    // --- DATA MANAGEMENT ---
    loadData() {
        const getFutureDate = (days) => {
            const future = new Date();
            future.setDate(future.getDate() + days);
            return future.toISOString().split('T')[0];
        };

        const initialData = {
            menu: [
                { id: 1, name: 'Margherita Pizza', category: 'Main Course', price: 450, description: 'Classic pizza with fresh tomatoes, mozzarella, and basil.', imageUrl: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=1170&q=80' },
                { id: 2, name: 'Pasta Carbonara', category: 'Main Course', price: 550, description: 'Creamy pasta with pancetta, egg yolk, and parmesan cheese.', imageUrl: 'https://images.unsplash.com/photo-1589227365533-5f830d593098?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=687&q=80' },
                { id: 3, name: 'Bruschetta', category: 'Appetizer', price: 250, description: 'Toasted bread with fresh tomatoes, garlic, and olive oil.', imageUrl: 'https://images.unsplash.com/photo-1505252585461-1e03eb1dae16?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=687&q=80' },
                { id: 4, name: 'Tiramisu', category: 'Dessert', price: 350, description: 'Classic Italian dessert with coffee, mascarpone, and cocoa.', imageUrl: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=1471&q=80' },
                { id: 5, name: 'Grilled Salmon', category: 'Main Course', price: 750, description: 'Perfectly grilled salmon fillet served with asparagus.', imageUrl: 'https://images.unsplash.com/photo-1519708227418-c8fd9a32b7a2?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=1470&q=80' },
                { id: 6, name: 'Caesar Salad', category: 'Appetizer', price: 300, description: 'Crisp romaine lettuce with Caesar dressing, croutons, and parmesan.', imageUrl: 'https://images.unsplash.com/photo-1550304943-4f24f54ddde9?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=1470&q=80' },
            ],
            workers: [ { id: 1, name: 'John Doe', role: 'Chef' }, { id: 2, name: 'Jane Smith', role: 'Server' } ],
            orders: [
                { id: 1, items: [{ id: 1, name: 'Margherita Pizza', category: 'Main Course', price: 450, quantity: 1, description: '', imageUrl:'' }], total: 450, status: 'pending', orderDate: new Date().toISOString() },
                { id: 2, items: [{ id: 2, name: 'Pasta Carbonara', category: 'Main Course', price: 550, quantity: 2, description: '', imageUrl:'' }], total: 1100, status: 'preparing', orderDate: new Date().toISOString() },
            ],
            reservations: [ { id: 1, name: 'Alice Johnson', date: getFutureDate(7), time: '19:30', guests: 4, status: 'Confirmed' } ],
            cart: []
        };
        try {
            const savedData = localStorage.getItem('flavorCompassData');
            if (savedData) {
                this.data = JSON.parse(savedData);
            } else {
                this.data = initialData;
                this.saveData();
            }
        } catch (error) {
            console.error("Failed to load or parse data, starting fresh.", error);
            this.data = initialData;
            this.saveData();
        }
    },
    saveData() {
        try {
            localStorage.setItem('flavorCompassData', JSON.stringify(this.data));
        } catch (error) {
            console.error("Failed to save data to localStorage", error);
        }
    },

    // --- PAGE INITIALIZERS & EVENT LISTENERS ---
    initAdminPages(page) {
        this.renderAdminNav(page);
        switch(page) {
            case 'summary': this.renderAdminSummary(); break;
            case 'menu': this.renderAdminMenu(); this.addAdminMenuListeners(); break;
            case 'workers': this.renderAdminWorkers(); this.addAdminWorkerListeners(); break;
            case 'reservations': this.renderAdminReservations(); this.addAdminReservationListeners(); break;
        }
    },
    initWorkerPage() {
        this.renderWorkerOrders();
        document.getElementById('orders-grid')?.addEventListener('change', e => {
            const target = e.target;
            if (target.tagName === 'SELECT') {
                const orderId = parseInt(target.dataset.orderId);
                const newStatus = target.value;
                this.updateOrderStatus(orderId, newStatus);
            }
        });
    },
    initUserPages(page) {
        this.renderUserNav(page);
        switch(page) {
            case 'menu': this.renderUserMenu(); this.addUserMenuListeners(); break;
            case 'reservations': this.renderUserReservations(); this.addReservationFormListener(); break;
            case 'dietbot': this.initDietBot(); break;
            case 'cart': this.renderCart(); this.addCartListeners(); break;
        }
    },
    
    // --- GEMINI API ---
    async initDietBot() {
        try {
            // Per instructions, API_KEY comes from process.env and is assumed to be available.
            this.genAI = new GoogleGenAI({ apiKey: process.env.API_KEY });
        } catch (error) {
            console.error("Gemini AI could not be initialized.", error);
            const chatBox = document.getElementById('chat-box');
            if (chatBox) {
                const errorMsg = document.createElement('div');
                errorMsg.className = 'chat-message bot';
                errorMsg.innerHTML = `<p>Could not connect to the AI service. The API key might be missing or invalid.</p>`;
                chatBox.appendChild(errorMsg);
            }
        }
        document.getElementById('dietbot-form')?.addEventListener('submit', e => this.handleDietbotSubmit(e));
    },
    async getDietBotResponse(prompt) {
        if (!this.genAI) {
            return "The AI model could not be initialized. Please ensure the API key is configured correctly.";
        }
        try {
            const menuString = this.data.menu.map(item => `${item.name} (${item.category}, ₹${item.price}): ${item.description}`).join('\n');
            const fullPrompt = `You are a friendly and helpful AI assistant for a restaurant called "Flavor Compass". Provide personalized food suggestions based on our menu. Be conversational. Here is our menu:\n\n--- MENU ---\n${menuString}\n\n--- USER'S REQUEST ---\n"${prompt}"\n\nPlease provide a helpful response. Do not use markdown formatting.`;
            
            const response = await this.genAI.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: fullPrompt,
            });

            return response.text;
        } catch (error) {
            console.error("Error from Gemini API:", error);
            return "Sorry, I'm having trouble connecting to my knowledge base. Please try again later.";
        }
    },

    // --- RENDER FUNCTIONS ---
    renderAdminNav(activePage) {
        const navContainer = document.getElementById('admin-nav');
        if (!navContainer) return;

        const navItems = [
            { name: 'Summary', page: 'summary', href: 'admin_summary.html' },
            { name: 'Menu', page: 'menu', href: 'admin_menu.html' },
            { name: 'Workers', page: 'workers', href: 'admin_workers.html' },
            { name: 'Reservations', page: 'reservations', href: 'admin_reservations.html' },
        ];
        
        navContainer.innerHTML = navItems.map(item => `
            <a href="${item.href}" class="tab-link ${activePage === item.page ? 'active' : ''}">${item.name}</a>
        `).join('');
    },
    renderAdminSummary() {
        const container = document.querySelector('#summary-content');
        if (!container) return;
        const activeOrders = this.data.orders.filter(o => o.status !== 'delivered').length;
        const totalRevenue = this.data.orders.filter(o => o.status === 'delivered').reduce((sum, order) => sum + order.total, 0);

        container.innerHTML = `
            <div class="summary-grid">
                <div class="summary-card"><h3>Total Menu Items</h3><p>${this.data.menu.length}</p></div>
                <div class="summary-card"><h3>Staff Members</h3><p>${this.data.workers.length}</p></div>
                <div class="summary-card"><h3>Active Orders</h3><p>${activeOrders}</p></div>
                <div class="summary-card"><h3>Confirmed Reservations</h3><p>${this.data.reservations.filter(r => r.status === 'Confirmed').length}</p></div>
            </div>
            <div class="financial-snapshot">
                <h3>Financial Snapshot</h3>
                <p>Total Revenue (from delivered orders): <strong>₹${totalRevenue.toFixed(2)}</strong></p>
            </div>
        `;
    },
    renderAdminMenu() {
        const container = document.querySelector('#menu-content');
        if (!container) return;
        const tableRows = this.data.menu.map(item => `
            <tr>
                <td>${item.name}</td><td>${item.category}</td><td>₹${item.price.toFixed(2)}</td>
                <td class="actions">
                    <button class="btn btn-edit" data-id="${item.id}">Edit</button>
                    <button class="btn btn-danger" data-id="${item.id}">Delete</button>
                </td>
            </tr>`).join('');
        container.innerHTML = `
            <div class="management-header"><h2>Menu Items</h2><button id="add-menu-item-btn" class="btn btn-primary">Add Item</button></div>
            <div class="table-wrapper">
                <table><thead><tr><th>Name</th><th>Category</th><th>Price</th><th class="actions">Actions</th></tr></thead><tbody>${tableRows}</tbody></table>
            </div>`;
    },
    renderAdminWorkers() {
        const container = document.querySelector('#workers-content');
        if (!container) return;
        const tableRows = this.data.workers.map(worker => `
            <tr>
                <td>${worker.name}</td><td>${worker.role}</td>
                <td class="actions">
                    <button class="btn btn-edit" data-id="${worker.id}">Edit</button>
                    <button class="btn btn-danger" data-id="${worker.id}">Delete</button>
                </td>
            </tr>`).join('');
        container.innerHTML = `
            <div class="management-header"><h2>Workers</h2><button id="add-worker-btn" class="btn btn-primary">Add Worker</button></div>
            <div class="table-wrapper">
                <table><thead><tr><th>Name</th><th>Role</th><th class="actions">Actions</th></tr></thead><tbody>${tableRows}</tbody></table>
            </div>`;
    },
    renderAdminReservations() {
        const container = document.querySelector('#reservations-content');
        if (!container) return;
        const tableRows = this.data.reservations.map(res => `
            <tr>
                <td>${res.name}</td><td>${res.date}</td><td>${res.time}</td><td>${res.guests}</td>
                <td><span class="status-badge ${res.status.toLowerCase()}">${res.status}</span></td>
                <td class="actions">${res.status === 'Confirmed' ? `<button class="btn btn-danger" data-id="${res.id}">Cancel</button>` : ''}</td>
            </tr>`).join('');
        container.innerHTML = `
            <div class="management-header"><h2>All Reservations</h2></div>
            <div class="table-wrapper">
                <table><thead><tr><th>Name</th><th>Date</th><th>Time</th><th>Guests</th><th>Status</th><th class="actions">Actions</th></tr></thead><tbody>${tableRows}</tbody></table>
            </div>`;
    },
    renderWorkerOrders() {
        const grid = document.getElementById('orders-grid');
        if (!grid) return;
        const activeOrders = this.data.orders.filter(o => o.status !== 'delivered');
        if (activeOrders.length === 0) {
            grid.innerHTML = `<p class="no-orders-msg">No active orders at the moment.</p>`;
            return;
        }
        grid.innerHTML = activeOrders.map(order => `
            <div class="order-card status-${order.status}">
                <div class="order-card-content">
                    <div class="order-card-header">
                        <h3>Order #${order.id}</h3>
                        <span class="status-badge ${order.status}">${order.status}</span>
                    </div>
                    <ul>${order.items.map(item => `<li>${item.quantity} x ${item.name}</li>`).join('')}</ul>
                </div>
                <div class="order-card-footer">
                    <p><strong>Total: ₹${order.total.toFixed(2)}</strong></p>
                    <select data-order-id="${order.id}">
                        <option value="pending" ${order.status === 'pending' ? 'selected' : ''}>Pending</option>
                        <option value="preparing" ${order.status === 'preparing' ? 'selected' : ''}>Preparing</option>
                        <option value="ready" ${order.status === 'ready' ? 'selected' : ''}>Ready</option>
                        <option value="delivered" ${order.status === 'delivered' ? 'selected' : ''}>Delivered</option>
                    </select>
                </div>
            </div>`).join('');
    },
    renderUserNav(activePage) {
        const navContainer = document.getElementById('user-nav');
        if (!navContainer) return;
        const navItems = [
            { name: 'Menu', page: 'menu', href: 'menu.html' },
            { name: 'Reservations', page: 'reservations', href: 'reservations.html' },
            { name: 'DietBot', page: 'dietbot', href: 'dietbot.html' },
            { name: 'Cart', page: 'cart', href: 'cart.html' },
        ];
    
        navContainer.innerHTML = navItems.map(item => {
            if (item.name === 'Cart') {
                return `<a href="${item.href}" class="nav-link cart-link ${activePage === item.page ? 'active' : ''}">
                            Cart <span id="cart-count" class="cart-count"></span>
                        </a>`;
            }
            return `<a href="${item.href}" class="nav-link ${activePage === item.page ? 'active' : ''}">${item.name}</a>`;
        }).join('');
    
        this.updateCartCount();
    },
    renderUserMenu() {
        const grid = document.getElementById('menu-grid');
        if (!grid) return;
        grid.innerHTML = this.data.menu.map(item => `
            <div class="menu-card">
                <div class="menu-card-img-container"><img src="${item.imageUrl}" alt="${item.name}" class="menu-card-img"></div>
                <div class="menu-card-body">
                    <h3>${item.name}</h3><p>${item.description}</p>
                    <div class="menu-card-footer">
                        <span class="price">₹${item.price.toFixed(2)}</span>
                        <button class="btn btn-primary add-to-cart-btn" data-item-id="${item.id}">Add to Cart</button>
                    </div>
                </div>
            </div>`).join('');
    },
    renderUserReservations() {
        const list = document.getElementById('reservation-list');
        if (!list) return;
        const userReservations = this.data.reservations.filter(r => r.status === 'Confirmed');
        if (userReservations.length === 0) {
            list.innerHTML = `<p class="no-reservations-msg">You have no upcoming reservations.</p>`;
            return;
        }
        list.innerHTML = userReservations.map(res => `
            <div class="reservation-item">
                <div><strong>${res.date} at ${res.time}</strong> for ${res.guests} guest(s)</div>
                <span class="status-badge confirmed">${res.status}</span>
            </div>`).join('');
    },
    renderCart() {
        const container = document.getElementById('cart-items-container');
        const summaryContainer = document.getElementById('cart-summary');
        if (!container || !summaryContainer) return;
    
        if (this.data.cart.length === 0) {
            container.innerHTML = `<div class="empty-cart"><p>Your cart is empty.</p><a href="menu.html" class="btn btn-primary">Browse Menu</a></div>`;
            summaryContainer.innerHTML = '';
            return;
        }
    
        container.innerHTML = this.data.cart.map(item => `
            <div class="cart-item">
                <img src="${item.imageUrl}" alt="${item.name}">
                <div class="cart-item-details"><h3>${item.name}</h3><p>₹${item.price.toFixed(2)}</p></div>
                <div class="cart-item-actions">
                    <button data-id="${item.id}" data-change="-1">-</button>
                    <span>${item.quantity}</span>
                    <button data-id="${item.id}" data-change="1">+</button>
                </div>
                <p class="cart-item-total"><strong>₹${(item.price * item.quantity).toFixed(2)}</strong></p>
            </div>`).join('');
    
        const total = this.data.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        summaryContainer.innerHTML = `
            <p class="total">Total: <span>₹${total.toFixed(2)}</span></p>
            <button class="btn btn-primary" id="place-order-btn">Place Order</button>`;
    },
    updateCartCount() {
        const countEl = document.getElementById('cart-count');
        if (countEl) {
            const totalItems = this.data.cart.reduce((sum, item) => sum + item.quantity, 0);
            countEl.textContent = totalItems;
            countEl.classList.toggle('hidden', totalItems === 0);
        }
    },
    
    // --- EVENT HANDLERS & LISTENERS ---
    
    // Admin Menu
    addAdminMenuListeners() {
        document.getElementById('add-menu-item-btn')?.addEventListener('click', () => this.openMenuModal());
        document.querySelector('#menu-content table')?.addEventListener('click', (e) => {
            const target = e.target;
            if (target.classList.contains('btn-edit')) {
                const id = parseInt(target.dataset.id);
                const item = this.data.menu.find(m => m.id === id);
                if (item) this.openMenuModal(item);
            } else if (target.classList.contains('btn-danger')) {
                const id = parseInt(target.dataset.id);
                this.deleteMenuItem(id);
            }
        });
    },
    openMenuModal(item = null) {
        const modal = document.getElementById('admin-modal');
        const backdrop = document.getElementById('modal-backdrop');
        if (!modal || !backdrop) return;
        
        modal.innerHTML = `
            <div class="modal-header"><h2 id="modal-title">${item ? 'Edit' : 'Add'} Menu Item</h2><button id="close-modal-btn" class="close-btn">&times;</button></div>
            <form id="modal-form">
                <input type="hidden" name="id" value="${item?.id || ''}">
                <div class="form-group"><label>Name</label><input type="text" name="name" value="${item?.name || ''}" required></div>
                <div class="form-group"><label>Category</label><input type="text" name="category" value="${item?.category || ''}" required></div>
                <div class="form-group"><label>Price</label><input type="number" name="price" value="${item?.price || ''}" step="0.01" required></div>
                <div class="form-group"><label>Description</label><textarea name="description" required>${item?.description || ''}</textarea></div>
                <div class="form-group"><label>Image URL</label><input type="text" name="imageUrl" value="${item?.imageUrl || ''}" required></div>
                <div class="modal-footer"><button type="button" id="cancel-modal-btn" class="btn">Cancel</button><button type="submit" class="btn btn-primary">Save</button></div>
            </form>`;
        
        modal.classList.remove('hidden');
        backdrop.classList.remove('hidden');

        document.getElementById('modal-form').addEventListener('submit', (e) => this.handleMenuFormSubmit(e));
        document.getElementById('close-modal-btn').addEventListener('click', () => this.closeModal());
        document.getElementById('cancel-modal-btn').addEventListener('click', () => this.closeModal());
        backdrop.addEventListener('click', () => this.closeModal());
    },
    handleMenuFormSubmit(event) {
        event.preventDefault();
        const formData = new FormData(event.target);
        const item = Object.fromEntries(formData.entries());
        item.price = parseFloat(item.price);
        item.id = item.id ? parseInt(item.id) : null;
        if (item.id) {
            this.data.menu = this.data.menu.map(m => m.id === item.id ? { ...m, ...item } : m);
        } else {
            item.id = Date.now();
            this.data.menu.push(item);
        }
        this.saveData();
        this.renderAdminMenu();
        this.closeModal();
    },
    deleteMenuItem(id) {
        if (confirm('Are you sure you want to delete this menu item?')) {
            this.data.menu = this.data.menu.filter(item => item.id !== id);
            this.saveData();
            this.renderAdminMenu();
        }
    },

    // Admin Workers
    addAdminWorkerListeners() {
        document.getElementById('add-worker-btn')?.addEventListener('click', () => this.openWorkerModal());
        document.querySelector('#workers-content table')?.addEventListener('click', (e) => {
            const target = e.target;
            if (target.classList.contains('btn-edit')) {
                const id = parseInt(target.dataset.id);
                const worker = this.data.workers.find(w => w.id === id);
                if (worker) this.openWorkerModal(worker);
            } else if (target.classList.contains('btn-danger')) {
                const id = parseInt(target.dataset.id);
                this.deleteWorker(id);
            }
        });
    },
    openWorkerModal(worker = null) {
        const modal = document.getElementById('admin-modal');
        const backdrop = document.getElementById('modal-backdrop');
        if (!modal || !backdrop) return;
        
        modal.innerHTML = `
            <div class="modal-header"><h2>${worker ? 'Edit' : 'Add'} Worker</h2><button id="close-modal-btn" class="close-btn">&times;</button></div>
            <form id="modal-form">
                <input type="hidden" name="id" value="${worker?.id || ''}">
                <div class="form-group"><label>Name</label><input type="text" name="name" value="${worker?.name || ''}" required></div>
                <div class="form-group"><label>Role</label><select name="role"><option value="Chef" ${worker?.role === 'Chef' ? 'selected' : ''}>Chef</option><option value="Server" ${worker?.role === 'Server' ? 'selected' : ''}>Server</option></select></div>
                <div class="modal-footer"><button type="button" id="cancel-modal-btn" class="btn">Cancel</button><button type="submit" class="btn btn-primary">Save</button></div>
            </form>`;
        
        modal.classList.remove('hidden');
        backdrop.classList.remove('hidden');

        document.getElementById('modal-form').addEventListener('submit', (e) => this.handleWorkerFormSubmit(e));
        document.getElementById('close-modal-btn').addEventListener('click', () => this.closeModal());
        document.getElementById('cancel-modal-btn').addEventListener('click', () => this.closeModal());
        backdrop.addEventListener('click', () => this.closeModal());
    },
    handleWorkerFormSubmit(event) {
        event.preventDefault();
        const formData = new FormData(event.target);
        const worker = Object.fromEntries(formData.entries());
        worker.id = worker.id ? parseInt(worker.id) : null;
        if (worker.id) {
            this.data.workers = this.data.workers.map(w => w.id === worker.id ? { ...w, ...worker } : w);
        } else {
            worker.id = Date.now();
            this.data.workers.push(worker);
        }
        this.saveData();
        this.renderAdminWorkers();
        this.closeModal();
    },
    deleteWorker(id) {
        if (confirm('Are you sure you want to delete this worker?')) {
            this.data.workers = this.data.workers.filter(w => w.id !== id);
            this.saveData();
            this.renderAdminWorkers();
        }
    },
    
    // Admin Reservations
    addAdminReservationListeners() {
        document.querySelector('#reservations-content table')?.addEventListener('click', e => {
            const target = e.target;
            if(target.classList.contains('btn-danger')){
                const id = parseInt(target.dataset.id);
                this.cancelReservation(id);
            }
        });
    },
    cancelReservation(id) {
        if (confirm('Are you sure you want to cancel this reservation?')) {
            const index = this.data.reservations.findIndex(r => r.id === id);
            if (index !== -1) {
                this.data.reservations[index].status = 'Cancelled';
                this.saveData();
                this.renderAdminReservations();
            }
        }
    },

    // Worker Page
    updateOrderStatus(orderId, newStatus) {
        const order = this.data.orders.find(o => o.id === orderId);
        if (order) {
            order.status = newStatus;
            this.saveData();
            this.renderWorkerOrders(); // Re-render to update the view
        }
    },
    
    // User Menu
    addUserMenuListeners() {
        document.getElementById('menu-grid')?.addEventListener('click', e => {
            const target = e.target;
            if (target.classList.contains('add-to-cart-btn')) {
                const itemId = parseInt(target.dataset.itemId);
                this.addToCart(itemId, target);
            }
        });
    },
    addToCart(itemId, button) {
        const existingItem = this.data.cart.find(item => item.id === itemId);
        if (existingItem) {
            existingItem.quantity++;
        } else {
            const itemToAdd = this.data.menu.find(item => item.id === itemId);
            if (itemToAdd) this.data.cart.push({ ...itemToAdd, quantity: 1 });
        }
        this.saveData();
        this.updateCartCount();
        
        button.textContent = 'Added!';
        button.classList.add('added');
        setTimeout(() => {
            button.textContent = 'Add to Cart';
            button.classList.remove('added');
        }, 1500);
    },

    // User Reservations
    addReservationFormListener() {
        document.getElementById('reservation-form')?.addEventListener('submit', e => {
            e.preventDefault();
            const formData = new FormData(e.target);
            const reservation = Object.fromEntries(formData.entries());
            reservation.id = Date.now();
            reservation.status = 'Confirmed';
            this.data.reservations.push(reservation);
            this.saveData();
            alert('Reservation confirmed!');
            e.target.reset();
            this.renderUserReservations();
        });
    },

    // User Dietbot
    handleDietbotSubmit(e) {
        e.preventDefault();
        const input = document.getElementById('chat-input');
        const message = input.value.trim();
        if (!message) return;
        
        const chatBox = document.getElementById('chat-box');
        chatBox.innerHTML += `<div class="chat-message user"><p>${message}</p></div>`;
        chatBox.scrollTop = chatBox.scrollHeight;
        input.value = '';
        
        const loadingBubble = document.createElement('div');
        loadingBubble.className = 'chat-message bot loading';
        loadingBubble.innerHTML = `<p class="thinking"><span>.</span><span>.</span><span>.</span></p>`;
        chatBox.appendChild(loadingBubble);
        chatBox.scrollTop = chatBox.scrollHeight;

        this.getDietBotResponse(message).then(response => {
            loadingBubble.remove();
            chatBox.innerHTML += `<div class="chat-message bot"><p>${response}</p></div>`;
            chatBox.scrollTop = chatBox.scrollHeight;
        });
    },
    
    // User Cart
    addCartListeners() {
        document.getElementById('cart-items-container')?.addEventListener('click', e => {
            const target = e.target;
            if (target.tagName === 'BUTTON') {
                const id = parseInt(target.dataset.id);
                const change = parseInt(target.dataset.change);
                this.updateCartQuantity(id, change);
            }
        });
        document.getElementById('cart-summary')?.addEventListener('click', e => {
            if (e.target.id === 'place-order-btn') {
                this.placeOrder();
            }
        });
    },
    updateCartQuantity(itemId, change) {
        const itemInCart = this.data.cart.find(item => item.id === itemId);
        if (itemInCart) {
            itemInCart.quantity += change;
            if (itemInCart.quantity <= 0) {
                this.data.cart = this.data.cart.filter(item => item.id !== itemId);
            }
        }
        this.saveData();
        this.renderCart();
        this.updateCartCount();
    },
    placeOrder() {
        if (this.data.cart.length === 0) return;
        if(confirm('Are you sure you want to place this order?')) {
            const newOrder = {
                id: Date.now(),
                items: [...this.data.cart],
                total: this.data.cart.reduce((sum, item) => sum + (item.price * item.quantity), 0),
                status: 'pending',
                orderDate: new Date().toISOString(),
            };
            this.data.orders.push(newOrder);
            this.data.cart = [];
            this.saveData();
            alert('Order placed successfully! Your order number is #' + newOrder.id);
            window.location.href = 'menu.html';
        }
    },

    // --- UTILS ---
    closeModal() {
        document.getElementById('admin-modal')?.classList.add('hidden');
        document.getElementById('modal-backdrop')?.classList.add('hidden');
    },
};

document.addEventListener('DOMContentLoaded', () => app.init());