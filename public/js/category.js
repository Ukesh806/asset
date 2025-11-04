document.addEventListener('DOMContentLoaded', () => {
    const categoryForm = document.getElementById('categoryForm');
    const categoryModal = new bootstrap.Modal(document.getElementById('categoryModal'));

    // Load categories
    loadCategories();

    // Form submission
    categoryForm.onsubmit = async (e) => {
        e.preventDefault();
        const categoryName = document.getElementById('categoryName').value;

        try {
            const response = await fetch('/api/categories', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: categoryName })
            });

            if (response.ok) {
                categoryModal.hide();
                categoryForm.reset();
                loadCategories();
            } else {
                const error = await response.json();
                alert(error.error || 'Error adding category');
            }
        } catch (error) {
            console.error('Error:', error);
            alert('Error adding category');
        }
    };
});

async function loadCategories() {
    try {
        const response = await fetch('/api/categories');
        const categories = await response.json();
        const tbody = document.getElementById('categoryTable').getElementsByTagName('tbody')[0];
        tbody.innerHTML = '';

        categories.forEach((category, index) => {
            const row = tbody.insertRow();
            row.innerHTML = `
                <td>${index + 1}</td>
                <td>${category.name}</td>
                <td class="text-center">
                    <button onclick="deleteCategory(${category.id})" class="btn btn-sm btn-danger">
                        <i class="bi bi-trash"></i> Delete
                    </button>
                </td>
            `;
        });
    } catch (error) {
        console.error('Error:', error);
        alert('Error loading categories');
    }
}

async function deleteCategory(id) {
    if (!confirm('Are you sure you want to delete this category?')) return;

    try {
        const response = await fetch(`/api/categories/${id}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            const result = await response.json();
            alert('Category deleted successfully');
            loadCategories();
        } else {
            // Handle error responses (400, 404, 500, etc.)
            try {
                const result = await response.json();
                if (result.assetCount && result.assetCount > 0) {
                    const message = result.error + '\n\nWould you like to go to the Assets page to reassign these assets?';
                    if (confirm(message)) {
                        window.location.href = 'assets.html';
                    }
                } else {
                    alert(result.error || 'Error deleting category');
                }
            } catch (parseError) {
                alert(`Error deleting category (${response.status})`);
            }
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Network error while deleting category');
    }
}
