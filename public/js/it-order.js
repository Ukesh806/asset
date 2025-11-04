// Load IT Orders into the table
async function loadITOrders() {
    try {
        const response = await fetch('http://localhost:5051/api/it-orders');
        const rawText = await response.text();

        if (!response.ok) {
            console.error('Error loading IT orders:', rawText);
            throw new Error('Failed to load IT orders');
        }

        let orders;
        try {
            orders = JSON.parse(rawText);
        } catch (err) {
            throw new Error('Invalid JSON from server');
        }

        const tbody = document.querySelector('#itOrdersTable tbody');
        tbody.innerHTML = '';

        if (!Array.isArray(orders) || orders.length === 0) {
            tbody.innerHTML = '<tr><td colspan="10" class="text-center">No IT orders found</td></tr>';
            return;
        }

        orders.forEach(order => {
            console.log('Processing order:', order); // Debug log
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${order.id ?? ''}</td>
                <td>${order.invoice_number ?? ''}</td>
                <td>${order.asset_name ?? ''}</td>
                <td>${order.model || ''}</td>
                <td>${order.asset_type ?? ''}</td>
                <td>${order.quantity ?? 1}</td>
                <td>${order.supplier_name || ''}</td>
                <td>${order.price ? order.price.toLocaleString() : ''}</td>
                <td>${order.assigned_by ?? ''}</td>
                <td>
                    <button class="btn btn-sm btn-danger" onclick="deleteITOrder(${order.id})">
                        <i class="fa fa-trash"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    } catch (error) {
        console.error(error);
        document.querySelector('#itOrdersTable tbody').innerHTML =
            '<tr><td colspan="10" class="text-center text-danger">Error loading IT orders</td></tr>';
    }
}

// Load suppliers into the supplier select dropdown
async function loadSuppliers() {
    try {
        const response = await fetch('http://localhost:5051/api/suppliers');
        const rawText = await response.text();

        if (!response.ok) {
            console.error('Error loading suppliers:', rawText);
            throw new Error('Failed to load suppliers');
        }

        let suppliers;
        try {
            suppliers = JSON.parse(rawText);
        } catch (err) {
            throw new Error('Invalid JSON from server');
        }

        const supplierSelect = document.querySelector('#supplierSelect');
        supplierSelect.innerHTML = '<option value="">Select Supplier</option>';

        suppliers.forEach(supplier => {
            const option = document.createElement('option');
            option.value = supplier.id;
            option.textContent = supplier.name ?? '';
            supplierSelect.appendChild(option);
        });
    } catch (error) {
        console.error(error);
        document.querySelector('#supplierSelect').innerHTML =
            '<option value="">Error loading suppliers</option>';
    }
}

// Save new IT order
async function saveITOrder() {
    try {
        const form = document.querySelector('#addITOrderForm');
        const formData = new FormData(form);

        // Debug: Log all form fields
        console.log('All form fields:', Object.fromEntries(formData));

        // Get and validate asset name
        const assetName = formData.get('asset_name')?.trim();
        console.log('Asset name:', assetName);
        if (!assetName) {
            alert('Asset name is required');
            return;
        }

        // Get and validate asset type
        const assetType = formData.get('asset_type')?.trim();
        console.log('Asset type:', assetType);
        if (!assetType) {
            alert('Asset type is required');
            return;
        }

        // Get and validate other required fields
        const invoiceNumber = formData.get('invoice_number')?.trim();
        const model = formData.get('model')?.trim();
        const quantity = formData.get('quantity');
        const supplierId = formData.get('supplier_id');
        const assignedBy = formData.get('assigned_by')?.trim();

        if (!invoiceNumber || !model || !quantity || !supplierId || !assignedBy) {
            alert('All fields are required');
            return;
        }

        const orderData = {
            invoice_number: invoiceNumber,
            asset_name: assetName,
            asset_type: assetType,
            stock_type: assetType,
            model: model,
            quantity: parseInt(quantity, 10) || 1,
            supplier_id: parseInt(supplierId, 10),
            assigned_by: assignedBy,
            price: parseFloat(formData.get('price')) || null,
            status: 'Available'
        };

        // Validate model and supplier
        if (!model) {
            alert('Model is required');
            return;
        }
        if (!supplierId) {
            alert('Supplier is required');
            return;
        }

        // Log the request data for debugging
        console.log('Sending order data:', JSON.stringify(orderData, null, 2));
        console.log('Request URL:', 'http://localhost:5051/api/it-orders');
        console.log('Request headers:', {
            'Content-Type': 'application/json',
            'Accept': 'application/json'
        });

        const response = await fetch('http://localhost:5051/api/it-orders', {
            method: 'POST',
            headers: { 
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify(orderData)
        });

        const responseData = await response.json();
        if (!response.ok) {
            console.error('Error saving IT order:', responseData);
            throw new Error(responseData.error || 'Failed to save IT order');
        }

        console.log('Order saved:', responseData);

        bootstrap.Modal.getInstance(document.querySelector('#addITOrderModal')).hide();
        form.reset();
        await loadITOrders();
    } catch (error) {
        console.error(error);
        alert('Error saving IT order: ' + error.message);
    }
}

// Delete IT order
async function deleteITOrder(id) {
    if (!confirm('Are you sure you want to delete this IT order?')) return;

    try {
        const response = await fetch(`http://localhost:5051/api/it-orders/${id}`, {
            method: 'DELETE'
        });

        if (!response.ok) {
            const rawText = await response.text();
            console.error('Error deleting order:', rawText);
            throw new Error('Failed to delete IT order');
        }

        await loadITOrders();
    } catch (error) {
        console.error(error);
        alert('Error deleting IT order: ' + error.message);
    }
}

// Initialize page
document.addEventListener('DOMContentLoaded', () => {
    loadITOrders();
    loadSuppliers();
});
