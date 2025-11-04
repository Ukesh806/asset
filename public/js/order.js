// Load departments for form
async function loadDepartments() {
    try {
        const response = await fetch('http://localhost:5051/api/departments');
        const departments = await response.json();
        
        const select = document.querySelector('select[name="department_id"]');
        select.innerHTML = '<option value="">Select Department</option>';
        departments.forEach(dept => {
            select.innerHTML += `<option value="${dept.id}">${dept.name}</option>`;
        });
    } catch (error) {
        console.error('Error loading departments:', error);
    }
}

// Load employees for requester selection
async function loadEmployees() {
    try {
        const response = await fetch('http://localhost:5051/api/employees');
        const employees = await response.json();
        
        const select = document.querySelector('select[name="requested_by"]');
        select.innerHTML = '<option value="">Select Employee</option>';
        employees.forEach(employee => {
            select.innerHTML += `<option value="${employee.id}">${employee.name}</option>`;
        });
    } catch (error) {
        console.error('Error loading employees:', error);
    }
}

// Load suppliers for form
async function loadSuppliers() {
    try {
        const response = await fetch('http://localhost:5051/api/suppliers');
        const suppliers = await response.json();
        
        const select = document.querySelector('select[name="supplier_id"]');
        select.innerHTML = '<option value="">Select Supplier</option>';
        suppliers.forEach(supplier => {
            select.innerHTML += `<option value="${supplier.id}">${supplier.name}</option>`;
        });
    } catch (error) {
        console.error('Error loading suppliers:', error);
    }
}

// Fetch and display orders
async function loadOrders() {
    try {
        const response = await fetch('http://localhost:5051/api/orders');
        const orders = await response.json();
        
        // Convert numeric fields to numbers
        const parsedOrders = orders.map(order => ({
            ...order,
            total_amount: Number(order.total_amount || 0),
            subtotal: Number(order.subtotal || 0),
            vat_amount: Number(order.vat_amount || 0)
        }));
        
        const tbody = document.querySelector('#orderTable tbody');
        tbody.innerHTML = '';
        
        parsedOrders.forEach(order => {
            tbody.innerHTML += `
                <tr>
                    <td>${order.order_number}</td>
                    <td>${new Date(order.order_date).toLocaleDateString()}</td>
                    <td>${order.department_name}</td>
                    <td>${order.requester_name}</td>
                    <td>
                        <span class="badge ${getStatusBadgeClass(order.status)}">${order.status}</span>
                    </td>
                    <td>$${parseFloat(order.total_amount || 0).toFixed(2)}</td>
                    <td>
                        <button class="btn btn-sm btn-primary" onclick="viewOrder(${order.id})">View</button>
                        <button class="btn btn-sm btn-warning" onclick="editOrder(${order.id})">Edit</button>
                        <button class="btn btn-sm btn-danger" onclick="deleteOrder(${order.id})">Delete</button>
                    </td>
                </tr>
            `;
        });
    } catch (error) {
        console.error('Error loading orders:', error);
        alert('Failed to load orders');
    }
}

// Get appropriate badge class based on status
function getStatusBadgeClass(status) {
    const statusClasses = {
        'Pending': 'bg-warning',
        'Approved': 'bg-success',
        'Rejected': 'bg-danger',
        'Completed': 'bg-info'
    };
    return statusClasses[status] || 'bg-secondary';
}

// Add new order item row
function addOrderItem() {
    const orderItems = document.getElementById('orderItems');
    const newItem = document.createElement('div');
    newItem.className = 'row mb-2 order-item';
    newItem.innerHTML = `
        <div class="col-md-4">
            <input type="text" class="form-control" placeholder="Item Name" name="items[]" required>
        </div>
        <div class="col-md-3">
            <input type="number" class="form-control" placeholder="Quantity" name="quantities[]" required>
        </div>
        <div class="col-md-3">
            <input type="number" class="form-control" placeholder="Unit Price" name="prices[]" step="0.01" required>
        </div>
        <div class="col-md-2">
            <button type="button" class="btn btn-danger btn-sm" onclick="removeOrderItem(this)">Remove</button>
        </div>
    `;
    orderItems.appendChild(newItem);
}

// Remove order item row
function removeOrderItem(button) {
    const itemRow = button.closest('.order-item');
    if (document.querySelectorAll('.order-item').length > 1) {
        itemRow.remove();
    } else {
        alert('At least one item is required');
    }
}

// Calculate total amount with VAT
function calculateTotal() {
    const quantities = Array.from(document.getElementsByName('quantities[]')).map(input => Number(input.value) || 0);
    const prices = Array.from(document.getElementsByName('prices[]')).map(input => Number(input.value) || 0);
    const subtotal = quantities.reduce((total, qty, index) => total + (qty * prices[index]), 0);
    
    // Get selected VAT rate
    const vatRate = Number(document.querySelector('input[name="vat_type"]:checked').value) / 100;
    const vatAmount = subtotal * vatRate;
    
    return {
        subtotal,
        vatAmount,
        total: subtotal + vatAmount
    };
}

// Update total when quantities, prices, or VAT type changes
function setupTotalCalculation() {
    const form = document.getElementById('addOrderForm');
    
    // Add event listeners to VAT radio buttons
    document.querySelectorAll('input[name="vat_type"]').forEach(radio => {
        radio.addEventListener('change', updateTotalDisplay);
    });
    
    // Add event listener to the form for quantity and price changes
    form.addEventListener('input', (event) => {
        if (event.target.matches('input[name="quantities[]"], input[name="prices[]"]')) {
            updateTotalDisplay();
        }
    });
}

// Update the total display
function updateTotalDisplay() {
    const totals = calculateTotal();
    const orderItems = document.getElementById('orderItems');
    
    // Create or update totals display
    let totalsDisplay = document.getElementById('orderTotals');
    if (!totalsDisplay) {
        totalsDisplay = document.createElement('div');
        totalsDisplay.id = 'orderTotals';
        totalsDisplay.className = 'mt-3';
        orderItems.after(totalsDisplay);
    }
    
    const vatType = document.querySelector('input[name="vat_type"]:checked').value;
    totalsDisplay.innerHTML = `
        <div class="row">
            <div class="col-md-8 offset-md-2">
                <div class="card">
                    <div class="card-body">
                        <div class="d-flex justify-content-between mb-2">
                            <span>Subtotal:</span>
                            <span>$${totals.subtotal.toFixed(2)}</span>
                        </div>
                        <div class="d-flex justify-content-between mb-2">
                            <span>VAT (${vatType}%):</span>
                            <span>$${totals.vatAmount.toFixed(2)}</span>
                        </div>
                        <div class="d-flex justify-content-between fw-bold">
                            <span>Total:</span>
                            <span>$${totals.total.toFixed(2)}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
}

// Save new order
async function saveOrder() {
    const form = document.getElementById('addOrderForm');
    const formData = new FormData(form);
    
    // Prepare order items
    const items = Array.from(document.getElementsByName('items[]')).map(input => input.value);
    const quantities = Array.from(document.getElementsByName('quantities[]')).map(input => Number(input.value));
    const prices = Array.from(document.getElementsByName('prices[]')).map(input => Number(input.value));
    
    const totals = calculateTotal();
    const orderData = {
        order_date: formData.get('order_date'),
        department_id: formData.get('department_id'),
        requested_by: formData.get('requested_by'),
        supplier_id: formData.get('supplier_id'),
        status: formData.get('status'),
        vat_type: formData.get('vat_type'),
        subtotal: totals.subtotal,
        vat_amount: totals.vatAmount,
        total_amount: totals.total,
        items: items.map((item, index) => ({
            name: item,
            quantity: quantities[index],
            unit_price: prices[index]
        }))
    };

    try {
        const response = await fetch('http://localhost:5051/api/orders', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(orderData)
        });

        if (response.ok) {
            const modal = bootstrap.Modal.getInstance(document.getElementById('addOrderModal'));
            modal.hide();
            loadOrders();
            form.reset();
            // Reset order items to single item
            document.getElementById('orderItems').innerHTML = `
                <div class="row mb-2 order-item">
                    <div class="col-md-4">
                        <input type="text" class="form-control" placeholder="Item Name" name="items[]" required>
                    </div>
                    <div class="col-md-3">
                        <input type="number" class="form-control" placeholder="Quantity" name="quantities[]" required>
                    </div>
                    <div class="col-md-3">
                        <input type="number" class="form-control" placeholder="Unit Price" name="prices[]" step="0.01" required>
                    </div>
                    <div class="col-md-2">
                        <button type="button" class="btn btn-danger btn-sm" onclick="removeOrderItem(this)">Remove</button>
                    </div>
                </div>
            `;
        } else {
            alert('Failed to save order');
        }
    } catch (error) {
        console.error('Error saving order:', error);
        alert('Failed to save order');
    }
}

// View order details
async function viewOrder(id) {
    try {
        const response = await fetch(`http://localhost:5051/api/orders/${id}`);
        const order = await response.json();
        
        // Show order details in a modal or redirect to a details page
        // This is a placeholder for the actual implementation
        alert(`Order details for Order #${order.order_number}`);
    } catch (error) {
        console.error('Error loading order:', error);
        alert('Failed to load order details');
    }
}

// Edit order
async function editOrder(id) {
    try {
        const response = await fetch(`http://localhost:5051/api/orders/${id}`);
        const order = await response.json();
        
        // Populate form with order data
        const form = document.getElementById('addOrderForm');
        form.querySelector('[name="order_date"]').value = order.order_date;
        form.querySelector('[name="department_id"]').value = order.department_id;
        form.querySelector('[name="requested_by"]').value = order.requested_by;
        form.querySelector('[name="supplier_id"]').value = order.supplier_id;
        form.querySelector('[name="status"]').value = order.status;
        form.querySelector(`[name="vat_type"][value="${order.vat_type}"]`).checked = true;
        
        // Populate order items
        document.getElementById('orderItems').innerHTML = '';
        order.items.forEach(item => {
            const itemDiv = document.createElement('div');
            itemDiv.className = 'row mb-2 order-item';
            itemDiv.innerHTML = `
                <div class="col-md-4">
                    <input type="text" class="form-control" placeholder="Item Name" name="items[]" value="${item.name}" required>
                </div>
                <div class="col-md-3">
                    <input type="number" class="form-control" placeholder="Quantity" name="quantities[]" value="${item.quantity}" required>
                </div>
                <div class="col-md-3">
                    <input type="number" class="form-control" placeholder="Unit Price" name="prices[]" value="${item.unit_price}" step="0.01" required>
                </div>
                <div class="col-md-2">
                    <button type="button" class="btn btn-danger btn-sm" onclick="removeOrderItem(this)">Remove</button>
                </div>
            `;
            document.getElementById('orderItems').appendChild(itemDiv);
        });
        
        // Show modal
        const modal = new bootstrap.Modal(document.getElementById('addOrderModal'));
        modal.show();
    } catch (error) {
        console.error('Error loading order:', error);
        alert('Failed to load order details');
    }
}

// Delete order
async function deleteOrder(id) {
    if (!confirm('Are you sure you want to delete this order?')) {
        return;
    }

    try {
        const response = await fetch(`http://localhost:5051/api/orders/${id}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            loadOrders();
        } else {
            alert('Failed to delete order');
        }
    } catch (error) {
        console.error('Error deleting order:', error);
        alert('Failed to delete order');
    }
}

// Initialize page
document.addEventListener('DOMContentLoaded', () => {
    loadDepartments();
    loadEmployees();
    loadSuppliers();
    loadOrders();
    setupTotalCalculation();
});
