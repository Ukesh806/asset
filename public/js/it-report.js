// Current report data
let currentReportData = [];

// Generate report based on filters
async function generateReport() {
    const filters = getReportFilters();
    
    try {
        const response = await fetch('http://localhost:5051/api/it-reports', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(filters)
        });

        if (response.ok) {
            const data = await response.json();
            currentReportData = data;
            displayReport(data, filters.reportType);
        } else {
            alert('Failed to generate report');
        }
    } catch (error) {
        console.error('Error generating report:', error);
        alert('Failed to generate report');
    }
}

// Get filters from form
function getReportFilters() {
    const form = document.getElementById('reportFilters');
    const formData = new FormData(form);
    return Object.fromEntries(formData.entries());
}

// Display report data in table
function displayReport(data, reportType) {
    const table = document.getElementById('reportTable');
    const thead = table.querySelector('thead');
    const tbody = table.querySelector('tbody');
    
    // Set headers based on report type
    thead.innerHTML = `<tr>${getReportHeaders(reportType)}</tr>`;
    
    // Clear existing data
    tbody.innerHTML = '';
    
    // Add data rows
    data.forEach(item => {
        tbody.innerHTML += `<tr>${getReportRow(item, reportType)}</tr>`;
    });
    
    // Add summary row if applicable
    if (data.length > 0) {
        tbody.innerHTML += `<tr class="table-info">${getReportSummary(data, reportType)}</tr>`;
    }
}

// Get table headers based on report type
function getReportHeaders(reportType) {
    switch (reportType) {
        case 'asset':
            return `
                <th>Asset ID</th>
                <th>Name</th>
                <th>Type</th>
                <th>Status</th>
                <th>Assigned To</th>
                <th>Last Updated</th>
            `;
        case 'order':
            return `
                <th>Order ID</th>
                <th>Requestor</th>
                <th>Item</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Created Date</th>
            `;
        case 'maintenance':
            return `
                <th>Asset ID</th>
                <th>Asset Name</th>
                <th>Type</th>
                <th>Last Maintenance</th>
                <th>Status</th>
                <th>Next Maintenance</th>
            `;
        default:
            return '';
    }
}

// Get table row based on report type
function getReportRow(item, reportType) {
    switch (reportType) {
        case 'asset':
            return `
                <td>${item.id}</td>
                <td>${item.name}</td>
                <td>${item.type}</td>
                <td><span class="badge bg-${getStatusBadgeColor(item.status)}">${item.status}</span></td>
                <td>${item.assigned_to || '-'}</td>
                <td>${new Date(item.updated_at).toLocaleDateString()}</td>
            `;
        case 'order':
            return `
                <td>${item.id}</td>
                <td>${item.requestor}</td>
                <td>${item.item}</td>
                <td><span class="badge bg-${getPriorityBadgeColor(item.priority)}">${item.priority}</span></td>
                <td><span class="badge bg-${getStatusBadgeColor(item.status)}">${item.status}</span></td>
                <td>${new Date(item.created_at).toLocaleDateString()}</td>
            `;
        case 'maintenance':
            return `
                <td>${item.asset_id}</td>
                <td>${item.asset_name}</td>
                <td>${item.type}</td>
                <td>${item.last_maintenance ? new Date(item.last_maintenance).toLocaleDateString() : 'Never'}</td>
                <td><span class="badge bg-${getStatusBadgeColor(item.status)}">${item.status}</span></td>
                <td>${item.next_maintenance ? new Date(item.next_maintenance).toLocaleDateString() : 'N/A'}</td>
            `;
        default:
            return '';
    }
}

// Get summary row based on report type
function getReportSummary(data, reportType) {
    switch (reportType) {
        case 'asset':
            const totalAssets = data.length;
            const availableAssets = data.filter(a => a.status.toLowerCase() === 'available').length;
            return `
                <td colspan="6">
                    <strong>Total Assets: ${totalAssets}</strong> | 
                    <strong>Available: ${availableAssets}</strong> | 
                    <strong>Assigned: ${totalAssets - availableAssets}</strong>
                </td>
            `;
        case 'order':
            const totalOrders = data.length;
            const pendingOrders = data.filter(o => o.status.toLowerCase() === 'pending').length;
            return `
                <td colspan="6">
                    <strong>Total Orders: ${totalOrders}</strong> | 
                    <strong>Pending: ${pendingOrders}</strong> | 
                    <strong>Completed: ${data.filter(o => o.status.toLowerCase() === 'completed').length}</strong>
                </td>
            `;
        case 'maintenance':
            return `
                <td colspan="6">
                    <strong>Total Assets: ${data.length}</strong> | 
                    <strong>Need Maintenance: ${data.filter(m => new Date(m.next_maintenance) <= new Date()).length}</strong>
                </td>
            `;
        default:
            return '';
    }
}

// Export current report to Excel
function exportToExcel() {
    if (currentReportData.length === 0) {
        alert('Please generate a report first');
        return;
    }

    // Create CSV content
    const filters = getReportFilters();
    const headers = getReportHeaders(filters.reportType)
        .replace(/<\/?th>/g, '')
        .split('\n')
        .map(line => line.trim())
        .filter(line => line)
        .join(',');

    const rows = currentReportData.map(item => {
        const row = getReportRow(item, filters.reportType)
            .replace(/<\/?td>/g, '')
            .replace(/<[^>]+>/g, '')
            .split('\n')
            .map(line => line.trim())
            .filter(line => line)
            .join(',');
        return row;
    }).join('\n');

    const csv = `${headers}\n${rows}`;

    // Create and trigger download
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('hidden', '');
    a.setAttribute('href', url);
    a.setAttribute('download', `it-report-${filters.reportType}-${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
}

// Helper function to get status badge color
function getStatusBadgeColor(status) {
    switch (status.toLowerCase()) {
        case 'available':
        case 'completed':
            return 'success';
        case 'assigned':
        case 'in-progress':
            return 'primary';
        case 'maintenance':
        case 'pending':
            return 'warning';
        case 'retired':
        case 'cancelled':
            return 'secondary';
        default:
            return 'info';
    }
}

// Helper function to get priority badge color
function getPriorityBadgeColor(priority) {
    switch (priority.toLowerCase()) {
        case 'low':
            return 'success';
        case 'medium':
            return 'warning';
        case 'high':
            return 'danger';
        case 'urgent':
            return 'danger';
        default:
            return 'secondary';
    }
}

// Initialize page
document.addEventListener('DOMContentLoaded', () => {
    // Add event listener for report type change
    document.querySelector('[name="reportType"]').addEventListener('change', () => {
        if (currentReportData.length > 0) {
            generateReport(); // Regenerate report when type changes
        }
    });
});
