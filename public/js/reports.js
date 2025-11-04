document.addEventListener('DOMContentLoaded', () => {
    // Initialize page
    loadUserInfo();
    generateReport();
    
    // Event listeners
    document.getElementById('reportType').addEventListener('change', handleReportTypeChange);
    document.getElementById('timeFilter').addEventListener('change', handleTimeFilterChange);
});

function loadUserInfo() {
    const currentUser = localStorage.getItem('currentUser');
    if (currentUser) {
        document.getElementById('currentUserName').textContent = currentUser;
    }
}

function handleReportTypeChange() {
    const reportType = document.getElementById('reportType').value;
    
    // Hide all report sections
    document.querySelectorAll('.report-section').forEach(section => {
        section.style.display = 'none';
    });
    
    // Show selected report section
    if (reportType === 'branch') {
        document.getElementById('branchReport').style.display = 'block';
    } else if (reportType === 'department') {
        document.getElementById('departmentReport').style.display = 'block';
    } else if (reportType === 'networth') {
        document.getElementById('networthReport').style.display = 'block';
    }
    
    generateReport();
}

function handleTimeFilterChange() {
    const timeFilter = document.getElementById('timeFilter').value;
    const monthFilter = document.getElementById('monthFilter');
    const yearFilter = document.getElementById('yearFilter');
    
    // Show/hide date filters based on selection
    if (timeFilter === 'monthly') {
        monthFilter.style.display = 'block';
        yearFilter.style.display = 'none';
    } else if (timeFilter === 'yearly') {
        monthFilter.style.display = 'none';
        yearFilter.style.display = 'block';
        yearFilter.value = new Date().getFullYear();
    } else {
        monthFilter.style.display = 'none';
        yearFilter.style.display = 'none';
    }
}

async function generateReport() {
    const reportType = document.getElementById('reportType').value;
    
    try {
        if (reportType === 'branch') {
            await loadBranchReport();
        } else if (reportType === 'department') {
            await loadDepartmentReport();
        } else if (reportType === 'networth') {
            await loadNetworthReport();
        }
    } catch (error) {
        console.error('Error generating report:', error);
        alert('Failed to generate report');
    }
}

async function loadBranchReport() {
    try {
        const response = await fetch('/api/reports/branches');
        const data = await response.json();
        
        const tbody = document.getElementById('branchTableBody');
        tbody.innerHTML = '';
        
        data.forEach(branch => {
            const row = tbody.insertRow();
            row.innerHTML = `
                <td>${branch.branch_name || 'Unassigned'}</td>
                <td>${branch.total_assets}</td>
                <td>$${parseFloat(branch.total_value || 0).toLocaleString()}</td>
                <td>${branch.categories}</td>
                <td>
                    <button class="btn btn-sm btn-info" onclick="viewBranchAssets(${branch.branch_id})">
                        <i class="fas fa-eye"></i> View Details
                    </button>
                </td>
            `;
        });
    } catch (error) {
        console.error('Error loading branch report:', error);
    }
}

async function loadDepartmentReport() {
    try {
        const response = await fetch('/api/reports/departments');
        const data = await response.json();
        
        const tbody = document.getElementById('departmentTableBody');
        tbody.innerHTML = '';
        
        data.forEach(dept => {
            const row = tbody.insertRow();
            row.innerHTML = `
                <td>${dept.department_name || 'Unassigned'}</td>
                <td>${dept.total_assets}</td>
                <td>$${parseFloat(dept.total_value || 0).toLocaleString()}</td>
                <td>${dept.categories}</td>
                <td>
                    <button class="btn btn-sm btn-info" onclick="viewDepartmentAssets(${dept.department_id})">
                        <i class="fas fa-eye"></i> View Details
                    </button>
                </td>
            `;
        });
    } catch (error) {
        console.error('Error loading department report:', error);
    }
}

async function loadNetworthReport() {
    try {
        const response = await fetch('/api/reports/networth');
        const data = await response.json();
        
        // Update table
        const tbody = document.getElementById('networthTableBody');
        tbody.innerHTML = '';
        
        let totalValue = data.reduce((sum, item) => sum + parseFloat(item.total_value || 0), 0);
        
        data.forEach(item => {
            const value = parseFloat(item.total_value || 0);
            const percentage = totalValue > 0 ? ((value / totalValue) * 100).toFixed(1) : 0;
            const avgValue = item.total_assets > 0 ? (value / item.total_assets).toFixed(2) : 0;
            
            const row = tbody.insertRow();
            row.innerHTML = `
                <td>${item.branch_name || 'Unassigned'}</td>
                <td>${item.total_assets}</td>
                <td>$${value.toLocaleString()}</td>
                <td>$${parseFloat(avgValue).toLocaleString()}</td>
                <td>${percentage}%</td>
            `;
        });
        
        // Create charts
        createBranchChart(data);
        createDepartmentChart();
        
    } catch (error) {
        console.error('Error loading networth report:', error);
    }
}

function createBranchChart(data) {
    const ctx = document.getElementById('branchChart').getContext('2d');
    
    // Destroy existing chart if it exists
    if (window.branchChartInstance) {
        window.branchChartInstance.destroy();
    }
    
    const labels = data.map(item => item.branch_name || 'Unassigned');
    const values = data.map(item => parseFloat(item.total_value || 0));
    
    window.branchChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Net Worth ($)',
                data: values,
                backgroundColor: [
                    '#FF6384',
                    '#36A2EB',
                    '#FFCE56',
                    '#4BC0C0',
                    '#9966FF',
                    '#FF9F40'
                ],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return '$' + value.toLocaleString();
                        }
                    }
                }
            }
        }
    });
}

async function createDepartmentChart() {
    try {
        const response = await fetch('/api/reports/departments');
        const data = await response.json();
        
        const ctx = document.getElementById('departmentChart').getContext('2d');
        
        // Destroy existing chart if it exists
        if (window.departmentChartInstance) {
            window.departmentChartInstance.destroy();
        }
        
        const labels = data.map(item => item.department_name || 'Unassigned');
        const values = data.map(item => parseFloat(item.total_value || 0));
        
        window.departmentChartInstance = new Chart(ctx, {
            type: 'pie',
            data: {
                labels: labels,
                datasets: [{
                    data: values,
                    backgroundColor: [
                        '#FF6384',
                        '#36A2EB',
                        '#FFCE56',
                        '#4BC0C0',
                        '#9966FF',
                        '#FF9F40',
                        '#FF6384',
                        '#36A2EB'
                    ]
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        position: 'bottom'
                    }
                }
            }
        });
    } catch (error) {
        console.error('Error creating department chart:', error);
    }
}

async function viewBranchAssets(branchId) {
    try {
        const response = await fetch(`/api/reports/branch-assets/${branchId}`);
        const assets = await response.json();
        
        const tbody = document.getElementById('assetDetailsTableBody');
        tbody.innerHTML = '';
        
        assets.forEach(asset => {
            const row = tbody.insertRow();
            row.innerHTML = `
                <td>${asset.name}</td>
                <td>${asset.category_name || 'N/A'}</td>
                <td>${asset.status}</td>
                <td>${asset.purchase_date ? new Date(asset.purchase_date).toLocaleDateString() : 'N/A'}</td>
                <td>$${parseFloat(asset.purchase_cost || 0).toLocaleString()}</td>
            `;
        });
        
        const modal = new bootstrap.Modal(document.getElementById('assetDetailsModal'));
        modal.show();
    } catch (error) {
        console.error('Error loading branch assets:', error);
        alert('Failed to load branch assets');
    }
}

async function viewDepartmentAssets(departmentId) {
    try {
        const response = await fetch(`/api/reports/department-assets/${departmentId}`);
        const assets = await response.json();
        
        const tbody = document.getElementById('assetDetailsTableBody');
        tbody.innerHTML = '';
        
        assets.forEach(asset => {
            const row = tbody.insertRow();
            row.innerHTML = `
                <td>${asset.name}</td>
                <td>${asset.category_name || 'N/A'}</td>
                <td>${asset.status}</td>
                <td>${asset.purchase_date ? new Date(asset.purchase_date).toLocaleDateString() : 'N/A'}</td>
                <td>$${parseFloat(asset.purchase_cost || 0).toLocaleString()}</td>
            `;
        });
        
        const modal = new bootstrap.Modal(document.getElementById('assetDetailsModal'));
        modal.show();
    } catch (error) {
        console.error('Error loading department assets:', error);
        alert('Failed to load department assets');
    }
}

function logout() {
    localStorage.removeItem('currentUser');
    window.location.href = 'login.html';
}
