document.addEventListener('DOMContentLoaded', () => {
    const modal = document.getElementById('categoryModal');
    const addBtn = document.getElementById('addCategoryBtn');
    const closeBtn = document.querySelector('.close');
    const categoryForm = document.getElementById('categoryForm');
    const categoryTable = document.getElementById('categoryTable').getElementsByTagName('tbody')[0];

    // Modal controls
    addBtn.onclick = () => modal.style.display = "block";
    closeBtn.onclick = () => modal.style.display = "none";
    window.onclick = (e) => {
        if (e.target == modal) modal.style.display = "none";
    }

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
                modal.style.display = "none";
                categoryForm.reset();
                loadCategories();
            } else {
                alert('Error adding category');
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

        categories.forEach(category => {
            const row = tbody.insertRow();
            row.innerHTML = `
                <td>${category.id}</td>
                <td>${category.name}</td>
                <td>
                    <button onclick="deleteCategory(${category.id})" class="btn-danger">Delete</button>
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

        const result = await response.json();

        if (response.ok) {
            alert('Category deleted successfully');
            loadCategories();
        } else {
            // Show specific error message from server
            alert(result.error || 'Error deleting category');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Network error while deleting category');
    }
}
