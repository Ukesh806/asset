// Load all suppliers
async function loadSuppliers() {
    try {
        console.log('Attempting to load suppliers from:', 'http://localhost:5051/api/suppliers');
        const response = await fetch('http://localhost:5051/api/suppliers', {
            headers: { 'Accept': 'application/json' }
        });
        
        const rawText = await response.text();
        console.log('Raw response:', rawText);
        
        if (!response.ok) {
            if (response.status === 404) {
                const tbody = document.querySelector('#supplierTable tbody');
                if (tbody) {
                    tbody.innerHTML = `
                        <tr>
                            <td colspan="8" class="text-center text-warning">
                                <div>API endpoint not found</div>
                                <div class="small mt-2">
                                    Please check:
                                    <ul class="list-unstyled">
                                        <li>Server is running</li>
                                        <li>API endpoint configuration</li>
                                        <li>Route definition in app.py</li>
                                    </ul>
                                </div>
                            </td>
                        </tr>
                    `;
                }
                throw new Error('API endpoint not found. Please check server configuration');
            }
            
            // For other errors, try to parse as JSON
            let errorDetails = rawText;
            try {
                const errObj = JSON.parse(rawText);
                errorDetails = errObj.error || errObj.message || rawText;
            } catch {}
            
            const tbody = document.querySelector('#supplierTable tbody');
            if (tbody) {
                tbody.innerHTML = `
                    <tr>
                        <td colspan="8" class="text-center text-danger">
                            Server Error: ${errorDetails}
                        </td>
                    </tr>
                `;
            }
            throw new Error(`Server error: ${errorDetails}`);
        }

        if (!response || !response.ok) {
            errorDetails = rawText || 'Unable to connect to server';
            try {
                const errObj = JSON.parse(rawText);
                errorDetails = errObj.error || errObj.message || errorDetails;
            } catch {}
            
            const tbody = document.querySelector('#supplierTable tbody');
            if (tbody) {
                tbody.innerHTML = `
                    <tr>
                        <td colspan="8" class="text-center text-danger">
                            <div>Server Error: ${errorDetails}</div>
                            <div class="small mt-2">
                                Please check:
                                <ul class="list-unstyled">
                                    <li>Server is running</li>
                                    <li>Database connection</li>
                                    <li>API endpoint configuration</li>
                                </ul>
                            </div>
                        </td>
                    </tr>
                `;
            }
            throw new Error(`Server error: ${errorDetails}`);
        }

        let suppliers;
        try {
            suppliers = JSON.parse(rawText);
        } catch (err) {
            console.error('Failed to parse suppliers JSON:', err);
            throw new Error('Invalid JSON from server');
        }

        console.log('Successfully loaded suppliers:', suppliers);

        const tbody = document.querySelector('#supplierTable tbody');
        if (!tbody) return;

        tbody.innerHTML = '';

        if (!Array.isArray(suppliers) || suppliers.length === 0) {
            tbody.innerHTML = '<tr><td colspan="8" class="text-center">No suppliers found</td></tr>';
            return;
        }

        suppliers.forEach(supplier => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${supplier.id ?? 'N/A'}</td>
                <td>${supplier.name ?? 'N/A'}</td>
                <td>${supplier.email ?? 'N/A'}</td>
                <td>${supplier.phone ?? 'N/A'}</td>
                <td>${supplier.contact_person ?? 'N/A'}</td>
                <td>${supplier.address ?? 'N/A'}</td>
                <td>
                    <span class="badge bg-${supplier.status === 'active' ? 'success' : 'danger'}">
                        ${supplier.status ?? 'unknown'}
                    </span>
                </td>
                <td>
                    <button class="btn btn-sm btn-primary me-2" onclick="editSupplier(${supplier.id})">
                        <i class="bi bi-pencil"></i>
                    </button>
                    <button class="btn btn-sm btn-danger" onclick="deleteSupplier(${supplier.id})">
                        <i class="bi bi-trash"></i>
                    </button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    } catch (error) {
        console.error('Error loading suppliers:', error);
        const tbody = document.querySelector('#supplierTable tbody');
        if (tbody) {
            tbody.innerHTML = '<tr><td colspan="8" class="text-center text-danger">Failed to load suppliers</td></tr>';
        }
    }
}

// Save new or edited supplier
async function saveSupplier() {
    try {
        const form = document.getElementById('addSupplierForm');
        const formData = new FormData(form);
        const data = {
            name: formData.get('name') || '',
            email: formData.get('email') || '',
            phone: formData.get('phone') || '',
            contact_person: formData.get('contact_person') || '',
            address: formData.get('address') || '',
            status: formData.get('status') || 'active'
        };

        const supplierId = formData.get('supplierId');
        const method = supplierId ? 'PUT' : 'POST';
        const url = supplierId
            ? `http://localhost:5051/api/suppliers/${supplierId}`
            : 'http://localhost:5051/api/suppliers';

        const response = await fetch(url, {
            method,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        const rawText = await response.text();
        if (!response.ok) {
            console.error('Server error:', rawText);
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        let savedSupplier;
        try {
            savedSupplier = JSON.parse(rawText);
        } catch (err) {
            console.error('Failed to parse response:', err);
            throw new Error('Invalid response from server');
        }

        console.log('Supplier saved:', savedSupplier);

        bootstrap.Modal.getInstance(document.getElementById('addSupplierModal')).hide();
        form.reset();
        await loadSuppliers();
    } catch (error) {
        console.error('Error saving supplier:', error);
        alert('Failed to save supplier: ' + error.message);
    }
}

// Edit supplier
async function editSupplier(id) {
    try {
        const response = await fetch(`http://localhost:5051/api/suppliers/${id}`);
        const rawText = await response.text();

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        let supplier;
        try {
            supplier = JSON.parse(rawText);
        } catch {
            throw new Error('Invalid JSON from server');
        }

        const form = document.getElementById('addSupplierForm');
        form.querySelector('#supplierId').value = supplier.id ?? '';
        form.querySelector('#name').value = supplier.name ?? '';
        form.querySelector('#email').value = supplier.email ?? '';
        form.querySelector('#phone').value = supplier.phone ?? '';
        form.querySelector('#contact_person').value = supplier.contact_person ?? '';
        form.querySelector('#address').value = supplier.address ?? '';
        form.querySelector('#status').value = supplier.status ?? 'active';

        document.querySelector('#addSupplierModal .modal-title').textContent = 'Edit Supplier';
        new bootstrap.Modal(document.getElementById('addSupplierModal')).show();
    } catch (error) {
        console.error('Error loading supplier details:', error);
        alert('Failed to load supplier details: ' + error.message);
    }
}

// Delete supplier
async function deleteSupplier(id) {
    if (!confirm('Are you sure you want to delete this supplier?')) return;

    try {
        const response = await fetch(`http://localhost:5051/api/suppliers/${id}`, { method: 'DELETE' });

        if (response.ok) {
            const result = await response.json();
            alert('Supplier deleted successfully');
            await loadSuppliers();
        } else {
            try {
                const result = await response.json();
                if (result.referenceCount && result.referenceCount > 0) {
                    const message = result.error + '\n\nWould you like to go to the Assets page to reassign these assets?';
                    if (confirm(message)) {
                        window.location.href = 'assets.html';
                    }
                } else {
                    alert(result.error || 'Failed to delete supplier');
                }
            } catch (parseError) {
                alert(`Failed to delete supplier (${response.status})`);
            }
        }
    } catch (error) {
        console.error('Error deleting supplier:', error);
        alert('Network error while deleting supplier');
    }
}

// Reset form when modal is closed
document.addEventListener('DOMContentLoaded', () => {
    const addSupplierModal = document.getElementById('addSupplierModal');
    if (addSupplierModal) {
        addSupplierModal.addEventListener('hidden.bs.modal', () => {
            const form = document.getElementById('addSupplierForm');
            if (form) {
                form.reset();
                form.querySelector('#supplierId').value = '';
            }
            document.querySelector('#addSupplierModal .modal-title').textContent = 'Add Supplier';
        });
    }
    loadSuppliers();
});
