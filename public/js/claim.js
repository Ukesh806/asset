// Load assets for form
async function loadAssets() {
    try {
        const response = await fetch('http://localhost:5051/api/assets');
        const assets = await response.json();
        
        const select = document.querySelector('select[name="asset_id"]');
        select.innerHTML = '<option value="">Select Asset</option>';
        assets.forEach(asset => {
            select.innerHTML += `<option value="${asset.id}">${asset.name} (${asset.type})</option>`;
        });
    } catch (error) {
        console.error('Error loading assets:', error);
    }
}

// Load employees for form
async function loadEmployees() {
    try {
        const response = await fetch('http://localhost:5051/api/employees');
        const employees = await response.json();
        
        const select = document.querySelector('select[name="claimed_by"]');
        select.innerHTML = '<option value="">Select Employee</option>';
        employees.forEach(employee => {
            select.innerHTML += `<option value="${employee.id}">${employee.name}</option>`;
        });
    } catch (error) {
        console.error('Error loading employees:', error);
    }
}

// Get appropriate badge class based on status
function getStatusBadgeClass(status) {
    const statusClasses = {
        'Pending': 'bg-warning',
        'Approved': 'bg-success',
        'Rejected': 'bg-danger',
        'Resolved': 'bg-info'
    };
    return statusClasses[status] || 'bg-secondary';
}

// Initialize charts
let claimStatusChart = null;
let claimTrendChart = null;

// Update dashboard summary cards
function updateSummaryCards(claims) {
    const counts = {
        total: claims.length,
        pending: claims.filter(c => c.status === 'Pending').length,
        approved: claims.filter(c => c.status === 'Approved').length,
        rejected: claims.filter(c => c.status === 'Rejected').length
    };

    document.getElementById('totalClaims').textContent = counts.total;
    document.getElementById('pendingClaims').textContent = counts.pending;
    document.getElementById('approvedClaims').textContent = counts.approved;
    document.getElementById('rejectedClaims').textContent = counts.rejected;
}

// Create claims by status chart
function createStatusChart(claims) {
    const statusCounts = {
        'Pending': claims.filter(c => c.status === 'Pending').length,
        'Approved': claims.filter(c => c.status === 'Approved').length,
        'Rejected': claims.filter(c => c.status === 'Rejected').length,
        'Resolved': claims.filter(c => c.status === 'Resolved').length
    };

    if (claimStatusChart) {
        claimStatusChart.destroy();
    }

    const ctx = document.getElementById('claimStatusChart').getContext('2d');
    claimStatusChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: Object.keys(statusCounts),
            datasets: [{
                data: Object.values(statusCounts),
                backgroundColor: [
                    'rgba(255, 193, 7, 0.5)',  // Pending - warning
                    'rgba(40, 167, 69, 0.5)',  // Approved - success
                    'rgba(220, 53, 69, 0.5)',  // Rejected - danger
                    'rgba(23, 162, 184, 0.5)'  // Resolved - info
                ],
                borderColor: [
                    'rgba(255, 193, 7, 1)',
                    'rgba(40, 167, 69, 1)',
                    'rgba(220, 53, 69, 1)',
                    'rgba(23, 162, 184, 1)'
                ],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'right'
                }
            }
        }
    });
}

// Create claims trend chart
function createTrendChart(claims) {
    // Group claims by date
    const dateGroups = {};
    claims.forEach(claim => {
        const date = new Date(claim.claim_date).toLocaleDateString();
        dateGroups[date] = (dateGroups[date] || 0) + 1;
    });

    // Get last 7 days
    const dates = [];
    const counts = [];
    const today = new Date();
    for (let i = 6; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        const dateStr = date.toLocaleDateString();
        dates.push(dateStr);
        counts.push(dateGroups[dateStr] || 0);
    }

    if (claimTrendChart) {
        claimTrendChart.destroy();
    }

    const ctx = document.getElementById('claimTrendChart').getContext('2d');
    claimTrendChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: dates,
            datasets: [{
                label: 'New Claims',
                data: counts,
                borderColor: 'rgba(54, 162, 235, 1)',
                backgroundColor: 'rgba(54, 162, 235, 0.1)',
                tension: 0.4,
                fill: true
            }]
        },
        options: {
            responsive: true,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: 1
                    }
                }
            }
        }
    });
}

// Load recent activity
async function loadRecentActivity() {
    try {
        const response = await fetch('http://localhost:5051/api/claims/recent-activity');
        const activities = await response.json();
        
        const tbody = document.querySelector('#recentActivityTable tbody');
        tbody.innerHTML = '';
        
        activities.forEach(activity => {
            tbody.innerHTML += `
                <tr>
                    <td>${new Date(activity.date).toLocaleString()}</td>
                    <td>${activity.claim_number}</td>
                    <td>${activity.asset_name}</td>
                    <td>${activity.action}</td>
                    <td>
                        <span class="badge ${getStatusBadgeClass(activity.status)}">
                            ${activity.status}
                        </span>
                    </td>
                    <td>${activity.comments || '-'}</td>
                </tr>
            `;
        });
    } catch (error) {
        console.error('Error loading recent activity:', error);
        alert('Failed to load recent activity');
    }
}

// Fetch and display claims
async function loadClaims(statusFilter = '') {
    try {
        let url = 'http://localhost:5051/api/claims';
        if (statusFilter) {
            url += `?status=${statusFilter}`;
        }
        
        const response = await fetch(url);
        const claims = await response.json();
        
        const tbody = document.querySelector('#claimTable tbody');
        tbody.innerHTML = '';
        
        claims.forEach(claim => {
            tbody.innerHTML += `
                <tr>
                    <td>${claim.claim_number}</td>
                    <td>${claim.asset_name}</td>
                    <td>${claim.claimer_name}</td>
                    <td>${new Date(claim.claim_date).toLocaleDateString()}</td>
                    <td>
                        <span class="badge ${getStatusBadgeClass(claim.status)}">${claim.status}</span>
                    </td>
                    <td>${claim.description.substring(0, 50)}${claim.description.length > 50 ? '...' : ''}</td>
                    <td>
                        <button class="btn btn-sm btn-info" onclick="viewClaim(${claim.id})">View</button>
                        <button class="btn btn-sm btn-primary" onclick="editClaim(${claim.id})">Edit</button>
                        ${claim.status === 'Pending' ? `
                            <button class="btn btn-sm btn-success" onclick="updateClaimStatus(${claim.id}, 'Approved')">Approve</button>
                            <button class="btn btn-sm btn-danger" onclick="updateClaimStatus(${claim.id}, 'Rejected')">Reject</button>
                        ` : ''}
                    </td>
                </tr>
            `;
        });

        // Update dashboard
        updateSummaryCards(claims);
        createStatusChart(claims);
        createTrendChart(claims);
    } catch (error) {
        console.error('Error loading claims:', error);
        alert('Failed to load claims');
    }
}

// Save new claim
async function saveClaim() {
    const form = document.getElementById('addClaimForm');
    const formData = new FormData(form);

    try {
        // Handle file uploads if present
        const fileInput = form.querySelector('[name="documents"]');
        if (fileInput.files.length > 0) {
            Array.from(fileInput.files).forEach(file => {
                formData.append('documents[]', file);
            });
        }

        const response = await fetch('http://localhost:5051/api/claims', {
            method: 'POST',
            body: formData
        });

        if (response.ok) {
            const modal = bootstrap.Modal.getInstance(document.getElementById('addClaimModal'));
            modal.hide();
            loadClaims(document.getElementById('statusFilter').value);
            form.reset();
        } else {
            alert('Failed to save claim');
        }
    } catch (error) {
        console.error('Error saving claim:', error);
        alert('Failed to save claim');
    }
}

// View claim details
async function viewClaim(id) {
    try {
        const response = await fetch(`http://localhost:5051/api/claims/${id}`);
        const claim = await response.json();
        
        const detailsDiv = document.getElementById('claimDetails');
        detailsDiv.innerHTML = `
            <div class="row">
                <div class="col-md-6">
                    <p><strong>Claim Number:</strong> ${claim.claim_number}</p>
                    <p><strong>Asset:</strong> ${claim.asset_name}</p>
                    <p><strong>Claimed By:</strong> ${claim.claimer_name}</p>
                    <p><strong>Claim Date:</strong> ${new Date(claim.claim_date).toLocaleDateString()}</p>
                </div>
                <div class="col-md-6">
                    <p><strong>Status:</strong> <span class="badge ${getStatusBadgeClass(claim.status)}">${claim.status}</span></p>
                    <p><strong>Created At:</strong> ${new Date(claim.created_at).toLocaleString()}</p>
                </div>
            </div>
            <div class="row mt-3">
                <div class="col-12">
                    <h6>Description:</h6>
                    <p>${claim.description}</p>
                </div>
            </div>
            ${claim.documents && claim.documents.length > 0 ? `
                <div class="row mt-3">
                    <div class="col-12">
                        <h6>Supporting Documents:</h6>
                        <ul>
                            ${claim.documents.map(doc => `
                                <li>
                                    <a href="${doc.url}" target="_blank">${doc.name}</a>
                                </li>
                            `).join('')}
                        </ul>
                    </div>
                </div>
            ` : ''}
            ${claim.status_history && claim.status_history.length > 0 ? `
                <div class="row mt-3">
                    <div class="col-12">
                        <h6>Status History:</h6>
                        <ul class="list-unstyled">
                            ${claim.status_history.map(history => `
                                <li class="mb-2">
                                    <strong>${new Date(history.date).toLocaleString()}</strong><br>
                                    Status changed to: <span class="badge ${getStatusBadgeClass(history.status)}">${history.status}</span><br>
                                    ${history.comments ? `Comments: ${history.comments}` : ''}
                                </li>
                            `).join('')}
                        </ul>
                    </div>
                </div>
            ` : ''}
        `;
        
        const modal = new bootstrap.Modal(document.getElementById('viewClaimModal'));
        modal.show();
    } catch (error) {
        console.error('Error loading claim details:', error);
        alert('Failed to load claim details');
    }
}

// Edit claim
async function editClaim(id) {
    try {
        const response = await fetch(`http://localhost:5051/api/claims/${id}`);
        const claim = await response.json();
        
        // Populate form with claim data
        const form = document.getElementById('addClaimForm');
        form.querySelector('[name="asset_id"]').value = claim.asset_id;
        form.querySelector('[name="claimed_by"]').value = claim.claimed_by;
        form.querySelector('[name="claim_date"]').value = claim.claim_date;
        form.querySelector('[name="status"]').value = claim.status;
        form.querySelector('[name="description"]').value = claim.description;
        
        // Show modal
        const modal = new bootstrap.Modal(document.getElementById('addClaimModal'));
        modal.show();
    } catch (error) {
        console.error('Error loading claim:', error);
        alert('Failed to load claim details');
    }
}

// Update claim status
async function updateClaimStatus(id, newStatus) {
    const comments = prompt('Please enter any comments for this status change:');
    
    try {
        const response = await fetch(`http://localhost:5051/api/claims/${id}/status`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                status: newStatus,
                comments: comments || ''
            })
        });

        if (response.ok) {
            loadClaims(document.getElementById('statusFilter').value);
        } else {
            alert('Failed to update claim status');
        }
    } catch (error) {
        console.error('Error updating claim status:', error);
        alert('Failed to update claim status');
    }
}

// Initialize page
document.addEventListener('DOMContentLoaded', () => {
    loadAssets();
    loadEmployees();
    loadClaims();
    loadRecentActivity();

    // Add status filter change event
    document.getElementById('statusFilter').addEventListener('change', (e) => {
        loadClaims(e.target.value);
    });

    // Set default date in the form to today
    const today = new Date().toISOString().split('T')[0];
    document.querySelector('input[name="claim_date"]').value = today;

    // Handle tab changes
    document.getElementById('dashboard-tab').addEventListener('shown.bs.tab', () => {
        // Refresh charts when switching to dashboard tab
        if (claimStatusChart) claimStatusChart.update();
        if (claimTrendChart) claimTrendChart.update();
    });
});
