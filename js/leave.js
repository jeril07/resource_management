// Leave form and table management
let selectedLeaveId = null;
let currentPage = 1;
let currentEnteredLeavesPage = 1; // New variable for entered leaves pagination
const recordsPerPage = 5;
const enteredLeavesPerPage = 5; // Number of records per page for entered leaves

// Initialize leave form and table when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Create pagination containers first to ensure they exist
    createPaginationContainer();
    createEnteredLeavesPaginationContainer();
    
    // Leave form submission
    document.getElementById('leave-form').addEventListener('submit', handleLeaveFormSubmit);

    // Leave update buttons
    document.getElementById('update-leave-btn').addEventListener('click', updateLeaveEntry);

    // Add resource button
    document.getElementById('add-resource-btn').addEventListener('click', () => {
        // Reset form and scroll to it
        document.getElementById('leave-form').reset();
        document.getElementById('update-leave-btn').disabled = true;
        selectedLeaveId = null;
        document.getElementById('leave-form').scrollIntoView({ behavior: 'smooth' });
    });

    // Search input event listener
    document.getElementById('resource-search').addEventListener('input', () => {
        currentPage = 1; // Reset to first page on search
        filterLeaveTable();
    });

    // Location filter change
    document.getElementById('location-filter').addEventListener('change', () => {
        currentPage = 1; // Reset to first page on filter change
        filterLeaveTable();
    });

    // Team filter change
    document.getElementById('team-filter').addEventListener('change', () => {
        currentPage = 1; // Reset to first page on filter change
        filterLeaveTable();
    });

    // Initialize the leave table and entered leaves
    initializeLeavePanel();
});

// Initialize leave panel when loaded or PI changed
function initializeLeavePanel() {
    // Reset to first page when changing PI
    currentPage = 1;
    currentEnteredLeavesPage = 1; // Reset entered leaves page

    // Update leave table
    updateLeaveTable();

    // Display entered leaves below the form
    displayEnteredLeavesBelow();

    // Populate filter dropdowns
    populateFilterDropdowns();
}

// Create pagination container for main table
function createPaginationContainer() {
    // Get the table container to place pagination after it
    const tableContainer = document.querySelector('.resource-table-container');
    
    if (!tableContainer) {
        console.log('Table container not found, will create pagination container after table load');
        // If table container doesn't exist yet, wait for it
        window.addEventListener('load', () => {
            setTimeout(createPaginationContainer, 500);
        });
        return;
    }
    
    // Check if pagination container already exists
    let paginationContainer = document.getElementById('pagination-container');
    if (paginationContainer) {
        return; // Already exists, no need to create
    }
    
    // Create pagination container
    paginationContainer = document.createElement('div');
    paginationContainer.id = 'pagination-container';
    paginationContainer.className = 'pagination-container';
    
    // Insert after table container
    tableContainer.parentNode.insertBefore(paginationContainer, tableContainer.nextSibling);
    console.log('Pagination container created successfully');
}

// Create pagination container for entered leaves table
function createEnteredLeavesPaginationContainer() {
    // Get the entered leaves container
    const enteredLeavesContainer = document.getElementById('entered-leaves-container');
    
    if (!enteredLeavesContainer) {
        console.log('Entered leaves container not found, will try again after page load');
        window.addEventListener('load', () => {
            setTimeout(createEnteredLeavesPaginationContainer, 500);
        });
        return;
    }
    
    // Check if pagination container already exists
    let paginationContainer = document.getElementById('entered-leaves-pagination-container');
    if (paginationContainer) {
        return; // Already exists, no need to create
    }
    
    // Create pagination container
    paginationContainer = document.createElement('div');
    paginationContainer.id = 'entered-leaves-pagination-container';
    paginationContainer.className = 'pagination-container';
    
    // Insert after entered leaves container
    enteredLeavesContainer.appendChild(paginationContainer);
    console.log('Entered leaves pagination container created successfully');

    // Add styles for pagination if not already added
    if (!document.getElementById('pagination-styles')) {
        const style = document.createElement('style');
        style.id = 'pagination-styles';
        style.textContent = `
            .pagination-btn {
                margin: 0 2px;
                padding: 5px 10px;
                border: 1px solid #ccc;
                background-color: #f8f8f8;
                cursor: pointer;
                border-radius: 3px;
                font-size: 14px;
            }
            .pagination-btn.active {
                background-color: #007bff;
                color: white;
                border-color: #007bff;
            }
            .pagination-btn:disabled {
                opacity: 0.5;
                cursor: not-allowed;
            }
            .pagination-container {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-top: 15px;
                padding: 10px 0;
            }
            .pagination-controls {
                display: flex;
                align-items: center;
            }
        `;
        document.head.appendChild(style);
    }
}

// Populate location and team filter dropdowns
function populateFilterDropdowns() {
    const locationFilter = document.getElementById('location-filter');
    const teamFilter = document.getElementById('team-filter');
    const leaves = appData.leaves[currentPI] || [];

    // Clear existing options except for "All"
    while (locationFilter.options.length > 1) {
        locationFilter.remove(1);
    }

    while (teamFilter.options.length > 1) {
        teamFilter.remove(1);
    }

    // Extract unique locations and teams
    const locations = [...new Set(leaves.map(leave => leave.location))];
    const teams = [...new Set(leaves.map(leave => leave.team))];

    // Add location options
    locations.forEach(location => {
        if (location) {
            const option = document.createElement('option');
            option.value = location;
            option.textContent = location;
            locationFilter.appendChild(option);
        }
    });

    // Add team options
    teams.forEach(team => {
        if (team) {
            const option = document.createElement('option');
            option.value = team;
            option.textContent = team;
            teamFilter.appendChild(option);
        }
    });
}

// Filter leave table based on search and filter criteria
function filterLeaveTable() {
    const searchTerm = document.getElementById('resource-search').value.toLowerCase();
    const locationFilter = document.getElementById('location-filter').value;
    const teamFilter = document.getElementById('team-filter').value;

    const tableBody = document.getElementById('leave-table-body');
    const leaves = appData.leaves[currentPI] || [];

    // Clear table
    tableBody.innerHTML = '';

    // Initialize totals
    let totalIt1 = 0;
    let totalIt2 = 0;
    let totalIt3 = 0;
    let totalIt4 = 0;
    let totalIt5 = 0;
    let totalIt6 = 0;
    let grandTotal = 0;

    // Filter leaves
    const filteredLeaves = leaves.filter(leave => {
        const matchesSearch = searchTerm === '' ||
            leave.resourceName.toLowerCase().includes(searchTerm);
        const matchesLocation = locationFilter === 'all' ||
            leave.location === locationFilter;
        const matchesTeam = teamFilter === 'all' ||
            leave.team === teamFilter;

        return matchesSearch && matchesLocation && matchesTeam;
    });

    // Calculate total pages
    const totalPages = Math.ceil(filteredLeaves.length / recordsPerPage);

    // Adjust current page if out of bounds
    if (currentPage > totalPages) {
        currentPage = Math.max(1, totalPages);
    }

    // Calculate start and end indices for pagination
    const startIndex = (currentPage - 1) * recordsPerPage;
    const endIndex = Math.min(startIndex + recordsPerPage, filteredLeaves.length);

    // Get current page records
    const pageRecords = filteredLeaves.slice(startIndex, endIndex);

    // Add rows to table for current page
    pageRecords.forEach(leave => {
        const row = document.createElement('tr');

        row.innerHTML = `
            <td>${leave.resourceName}</td>
            <td>${leave.team}</td>
            <td>${leave.location}</td>
            <td>${leave.capacity}%</td>
            <td>${leave.it1Hours}</td>
            <td>${leave.it2Hours}</td>
            <td>${leave.it3Hours}</td>
            <td>${leave.it4Hours}</td>
            <td>${leave.it5Hours}</td>
            <td>${leave.it6Hours}</td>
            <td>${leave.totalHours}</td>
            <td>
                <button class="action-btn edit-btn" data-id="${leave.id}">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="action-btn delete-btn" data-id="${leave.id}">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        `;

        tableBody.appendChild(row);
    });

    // Calculate totals for all filtered records (not just current page)
    filteredLeaves.forEach(leave => {
        totalIt1 += leave.it1Hours;
        totalIt2 += leave.it2Hours;
        totalIt3 += leave.it3Hours;
        totalIt4 += leave.it4Hours;
        totalIt5 += leave.it5Hours;
        totalIt6 += leave.it6Hours;
        grandTotal += leave.totalHours;
    });

    // Update totals in footer
    document.getElementById('total-it1').textContent = totalIt1;
    document.getElementById('total-it2').textContent = totalIt2;
    document.getElementById('total-it3').textContent = totalIt3;
    document.getElementById('total-it4').textContent = totalIt4;
    document.getElementById('total-it5').textContent = totalIt5;
    document.getElementById('total-it6').textContent = totalIt6;
    document.getElementById('grand-total').textContent = grandTotal;

    // Add event listeners to action buttons
    document.querySelectorAll('#leave-table-body .edit-btn').forEach(btn => {
        btn.addEventListener('click', editLeaveEntry);
    });

    document.querySelectorAll('#leave-table-body .delete-btn').forEach(btn => {
        btn.addEventListener('click', deleteLeaveEntry);
    });

    // Update "no results" message
    const noResultsMessage = document.getElementById('no-results-message');
    if (filteredLeaves.length === 0) {
        noResultsMessage.style.display = 'block';
    } else {
        noResultsMessage.style.display = 'none';
    }

    // Create pagination container if it doesn't exist yet and update controls
    createPaginationContainer();
    setTimeout(() => {
        updatePaginationControls(filteredLeaves.length, totalPages);
    }, 0);
}

// Update pagination controls for main table
function updatePaginationControls(totalRecords, totalPages) {
    // Get pagination container
    let paginationContainer = document.getElementById('pagination-container');
    if (!paginationContainer) {
        console.log('Pagination container not found. Creating new container.');
        createPaginationContainer();
        
        // Try again after a brief delay
        paginationContainer = document.getElementById('pagination-container');
        if (!paginationContainer) {
            console.error('Still unable to find pagination container after creation attempt.');
            return;
        }
    }

    // Clear existing controls
    paginationContainer.innerHTML = '';

    // Don't show pagination if no pages or only one page
    if (totalPages <= 1) {
        return;
    }

    // Create pagination info
    const paginationInfo = document.createElement('div');
    paginationInfo.className = 'pagination-info';
    paginationInfo.textContent = `Page ${currentPage} of ${totalPages} (${totalRecords} records)`;
    paginationContainer.appendChild(paginationInfo);

    // Create pagination controls
    const paginationControls = document.createElement('div');
    paginationControls.className = 'pagination-controls';

    // First page button
    const firstPageBtn = document.createElement('button');
    firstPageBtn.innerHTML = '&laquo;';  // HTML entity for <<
    firstPageBtn.className = 'pagination-btn';
    firstPageBtn.disabled = currentPage === 1;
    firstPageBtn.addEventListener('click', () => {
        currentPage = 1;
        filterLeaveTable();
    });
    paginationControls.appendChild(firstPageBtn);

    // Previous page button
    const prevPageBtn = document.createElement('button');
    prevPageBtn.innerHTML = '&lsaquo;';  // HTML entity for <
    prevPageBtn.className = 'pagination-btn';
    prevPageBtn.disabled = currentPage === 1;
    prevPageBtn.addEventListener('click', () => {
        if (currentPage > 1) {
            currentPage--;
            filterLeaveTable();
        }
    });
    paginationControls.appendChild(prevPageBtn);

    // Page numbers
    const maxPageButtonsToShow = 5;
    let startPage = Math.max(1, currentPage - Math.floor(maxPageButtonsToShow / 2));
    let endPage = Math.min(totalPages, startPage + maxPageButtonsToShow - 1);

    // Adjust startPage if we're near the end
    if (endPage - startPage + 1 < maxPageButtonsToShow) {
        startPage = Math.max(1, endPage - maxPageButtonsToShow + 1);
    }

    // Add page number buttons
    for (let i = startPage; i <= endPage; i++) {
        const pageBtn = document.createElement('button');
        pageBtn.textContent = i;
        pageBtn.className = `pagination-btn ${i === currentPage ? 'active' : ''}`;
        pageBtn.addEventListener('click', () => {
            currentPage = i;
            filterLeaveTable();
        });
        paginationControls.appendChild(pageBtn);
    }

    // Next page button
    const nextPageBtn = document.createElement('button');
    nextPageBtn.innerHTML = '&rsaquo;';  // HTML entity for >
    nextPageBtn.className = 'pagination-btn';
    nextPageBtn.disabled = currentPage === totalPages;
    nextPageBtn.addEventListener('click', () => {
        if (currentPage < totalPages) {
            currentPage++;
            filterLeaveTable();
        }
    });
    paginationControls.appendChild(nextPageBtn);

    // Last page button
    const lastPageBtn = document.createElement('button');
    lastPageBtn.innerHTML = '&raquo;';  // HTML entity for >>
    lastPageBtn.className = 'pagination-btn';
    lastPageBtn.disabled = currentPage === totalPages;
    lastPageBtn.addEventListener('click', () => {
        currentPage = totalPages;
        filterLeaveTable();
    });
    paginationControls.appendChild(lastPageBtn);

    paginationContainer.appendChild(paginationControls);
}

// Update pagination controls for entered leaves table
function updateEnteredLeavesPaginationControls(totalRecords, totalPages) {
    // Get pagination container
    let paginationContainer = document.getElementById('entered-leaves-pagination-container');
    if (!paginationContainer) {
        console.log('Entered leaves pagination container not found. Creating new container.');
        createEnteredLeavesPaginationContainer();
        
        // Try again after a brief delay
        paginationContainer = document.getElementById('entered-leaves-pagination-container');
        if (!paginationContainer) {
            console.error('Still unable to find entered leaves pagination container after creation attempt.');
            return;
        }
    }

    // Clear existing controls
    paginationContainer.innerHTML = '';

    // Don't show pagination if no pages or only one page
    if (totalPages <= 1) {
        return;
    }

    // Create pagination info
    const paginationInfo = document.createElement('div');
    paginationInfo.className = 'pagination-info';
    paginationInfo.textContent = `Page ${currentEnteredLeavesPage} of ${totalPages} (${totalRecords} records)`;
    paginationContainer.appendChild(paginationInfo);

    // Create pagination controls
    const paginationControls = document.createElement('div');
    paginationControls.className = 'pagination-controls';

    // First page button
    const firstPageBtn = document.createElement('button');
    firstPageBtn.innerHTML = '&laquo;';  // HTML entity for <<
    firstPageBtn.className = 'pagination-btn';
    firstPageBtn.disabled = currentEnteredLeavesPage === 1;
    firstPageBtn.addEventListener('click', () => {
        currentEnteredLeavesPage = 1;
        displayEnteredLeavesBelow();
    });
    paginationControls.appendChild(firstPageBtn);

    // Previous page button
    const prevPageBtn = document.createElement('button');
    prevPageBtn.innerHTML = '&lsaquo;';  // HTML entity for <
    prevPageBtn.className = 'pagination-btn';
    prevPageBtn.disabled = currentEnteredLeavesPage === 1;
    prevPageBtn.addEventListener('click', () => {
        if (currentEnteredLeavesPage > 1) {
            currentEnteredLeavesPage--;
            displayEnteredLeavesBelow();
        }
    });
    paginationControls.appendChild(prevPageBtn);

    // Page numbers
    const maxPageButtonsToShow = 5;
    let startPage = Math.max(1, currentEnteredLeavesPage - Math.floor(maxPageButtonsToShow / 2));
    let endPage = Math.min(totalPages, startPage + maxPageButtonsToShow - 1);

    // Adjust startPage if we're near the end
    if (endPage - startPage + 1 < maxPageButtonsToShow) {
        startPage = Math.max(1, endPage - maxPageButtonsToShow + 1);
    }

    // Add page number buttons
    for (let i = startPage; i <= endPage; i++) {
        const pageBtn = document.createElement('button');
        pageBtn.textContent = i;
        pageBtn.className = `pagination-btn ${i === currentEnteredLeavesPage ? 'active' : ''}`;
        pageBtn.addEventListener('click', () => {
            currentEnteredLeavesPage = i;
            displayEnteredLeavesBelow();
        });
        paginationControls.appendChild(pageBtn);
    }

    // Next page button
    const nextPageBtn = document.createElement('button');
    nextPageBtn.innerHTML = '&rsaquo;';  // HTML entity for >
    nextPageBtn.className = 'pagination-btn';
    nextPageBtn.disabled = currentEnteredLeavesPage === totalPages;
    nextPageBtn.addEventListener('click', () => {
        if (currentEnteredLeavesPage < totalPages) {
            currentEnteredLeavesPage++;
            displayEnteredLeavesBelow();
        }
    });
    paginationControls.appendChild(nextPageBtn);

    // Last page button
    const lastPageBtn = document.createElement('button');
    lastPageBtn.innerHTML = '&raquo;';  // HTML entity for >>
    lastPageBtn.className = 'pagination-btn';
    lastPageBtn.disabled = currentEnteredLeavesPage === totalPages;
    lastPageBtn.addEventListener('click', () => {
        currentEnteredLeavesPage = totalPages;
        displayEnteredLeavesBelow();
    });
    paginationControls.appendChild(lastPageBtn);

    paginationContainer.appendChild(paginationControls);
}

// Display entered leaves below the form with pagination
function displayEnteredLeavesBelow() {
    const enteredLeavesContainer = document.getElementById('entered-leaves-container');
    const leaves = appData.leaves[currentPI] || [];

    // Clear previous content except pagination container
    // Store pagination container if it exists
    const paginationContainer = document.getElementById('entered-leaves-pagination-container');
    enteredLeavesContainer.innerHTML = '';
    
    // Add pagination container back if it existed
    if (paginationContainer) {
        enteredLeavesContainer.appendChild(paginationContainer);
    } else {
        // Create pagination container if it doesn't exist
        createEnteredLeavesPaginationContainer();
    }

    // Create table if leaves exist
    if (leaves.length > 0) {
        // Calculate total pages
        const totalPages = Math.ceil(leaves.length / enteredLeavesPerPage);
        
        // Adjust current page if out of bounds
        if (currentEnteredLeavesPage > totalPages) {
            currentEnteredLeavesPage = Math.max(1, totalPages);
        }
        
        // Calculate start and end indices for pagination
        const startIndex = (currentEnteredLeavesPage - 1) * enteredLeavesPerPage;
        const endIndex = Math.min(startIndex + enteredLeavesPerPage, leaves.length);
        
        // Get current page records
        const pageLeaves = leaves.slice(startIndex, endIndex);
        
        const table = document.createElement('table');
        table.className = 'entered-leaves-table';

        // Create table header
        const headerRow = table.createTHead().insertRow();
        const headers = [
            'Resource Name', 'Team', 'Location', 'Capacity (%)',
            'IT1 Leave', 'IT2 Leave', 'IT3 Leave',
            'IT4 Leave', 'IT5 Leave', 'IT6 Leave', 'Total Hours'
        ];

        headers.forEach(headerText => {
            const th = document.createElement('th');
            th.textContent = headerText;
            headerRow.appendChild(th);
        });

        // Create table body
        const tbody = table.createTBody();

        // Add rows for current page of leave entries
        pageLeaves.forEach(leave => {
            const row = tbody.insertRow();
            row.insertCell().textContent = leave.resourceName;
            row.insertCell().textContent = leave.team;
            row.insertCell().textContent = leave.location;
            row.insertCell().textContent = `${leave.capacity}%`;
            row.insertCell().textContent = leave.it1Leave;
            row.insertCell().textContent = leave.it2Leave;
            row.insertCell().textContent = leave.it3Leave;
            row.insertCell().textContent = leave.it4Leave;
            row.insertCell().textContent = leave.it5Leave;
            row.insertCell().textContent = leave.it6Leave;
            row.insertCell().textContent = leave.totalHours;
        });

        // Insert table before pagination container
        enteredLeavesContainer.insertBefore(table, paginationContainer || null);
        
        // Update pagination controls
        setTimeout(() => {
            updateEnteredLeavesPaginationControls(leaves.length, totalPages);
        }, 0);
    } else {
        // Show message if no leaves are entered
        const noLeavesMsg = document.createElement('p');
        noLeavesMsg.textContent = 'No leaves have been entered yet.';
        noLeavesMsg.className = 'no-leaves-message';
        enteredLeavesContainer.insertBefore(noLeavesMsg, paginationContainer || null);
    }
}

// Handle leave form submission
function handleLeaveFormSubmit(e) {
    e.preventDefault();

    // Get form values
    const resourceName = document.getElementById('resource-name').value.trim();
    const team = document.getElementById('resource-team').value;
    const location = document.getElementById('resource-location').value;
    const capacity = parseInt(document.getElementById('capacity').value) || 100;
    const it1Leave = parseInt(document.getElementById('it1-leave').value) || 0;
    const it2Leave = parseInt(document.getElementById('it2-leave').value) || 0;
    const it3Leave = parseInt(document.getElementById('it3-leave').value) || 0;
    const it4Leave = parseInt(document.getElementById('it4-leave').value) || 0;
    const it5Leave = parseInt(document.getElementById('it5-leave').value) || 0;
    const it6Leave = parseInt(document.getElementById('it6-leave').value) || 0;

    // Validate location selection
    if (!location) {
        alert('Please select a location.');
        return;
    }

    // Validate team selection
    if (!team) {
        alert('Please select a team.');
        return;
    }

    // Get holiday data for the selected location
    const holidays = appData.holidays[currentPI] || [];
    const locationHoliday = holidays.find(h => h.location === location);

    if (!locationHoliday) {
        alert(`No holiday data found for location: ${location}`);
        return;
    }

    // Get iteration data
    const iterationData = appData.iterations[currentPI];

    if (!iterationData) {
        alert('No iteration data found. Please set up iteration days first.');
        return;
    }

    // Calculate available hours for each iteration
    const it1Hours = calculateAvailableHours(iterationData.it1, locationHoliday.it1, it1Leave, capacity);
    const it2Hours = calculateAvailableHours(iterationData.it2, locationHoliday.it2, it2Leave, capacity);
    const it3Hours = calculateAvailableHours(iterationData.it3, locationHoliday.it3, it3Leave, capacity);
    const it4Hours = calculateAvailableHours(iterationData.it4, locationHoliday.it4, it4Leave, capacity);
    const it5Hours = calculateAvailableHours(iterationData.it5, locationHoliday.it5, it5Leave, capacity);
    const it6Hours = calculateAvailableHours(iterationData.it6, locationHoliday.it6, it6Leave, capacity);

    // Calculate total hours
    const totalHours = it1Hours + it2Hours + it3Hours + it4Hours + it5Hours + it6Hours;

    // Create leave entry
    const leaveEntry = {
        id: selectedLeaveId || generateId(),
        pi: currentPI,
        resourceName,
        team,
        location,
        capacity,
        it1Leave,
        it2Leave,
        it3Leave,
        it4Leave,
        it5Leave,
        it6Leave,
        it1Hours,
        it2Hours,
        it3Hours,
        it4Hours,
        it5Hours,
        it6Hours,
        totalHours
    };

    // Initialize leaves array for current PI if it doesn't exist
    if (!appData.leaves[currentPI]) {
        appData.leaves[currentPI] = [];
    }

    if (selectedLeaveId) {
        // Update existing leave entry
        const index = appData.leaves[currentPI].findIndex(l => l.id === selectedLeaveId);
        if (index !== -1) {
            appData.leaves[currentPI][index] = leaveEntry;
        }
    } else {
        // Add new leave entry
        appData.leaves[currentPI].push(leaveEntry);
    }

    // Save data
    saveDataToStorage();

    // Update UI
    updateLeaveTable();

    // Repopulate filter dropdowns with new data
    populateFilterDropdowns();

    // Display updated entered leaves
    currentEnteredLeavesPage = 1; // Reset to first page when adding/updating
    displayEnteredLeavesBelow();

    // Reset form
    document.getElementById('leave-form').reset();

    // Disable update button
    document.getElementById('update-leave-btn').disabled = true;
    selectedLeaveId = null;
}

// Calculate available hours based on formula
function calculateAvailableHours(iterationDays, holidayDays, leaveDays, capacity) {
    // Formula: (Iteration Days - Holiday Days - Leave Days) × (Capacity %)
    const workDays = Math.max(0, iterationDays - holidayDays - leaveDays);
    const hours = workDays * 8 * (capacity / 100); // Assuming 8 hours per work day
    return Math.round(hours); // Round to nearest integer
}

// Update leave table with current data
function updateLeaveTable() {
    // Reset filters
    document.getElementById('resource-search').value = '';
    document.getElementById('location-filter').value = 'all';
    document.getElementById('team-filter').value = 'all';

    // Apply filtered view (with empty filters)
    filterLeaveTable();
}

// Edit leave entry
function editLeaveEntry(e) {
    const leaveId = e.currentTarget.getAttribute('data-id');
    const leave = findLeaveById(leaveId);

    if (leave) {
        // Populate form with leave data
        document.getElementById('resource-name').value = leave.resourceName;
        document.getElementById('resource-team').value = leave.team;
        document.getElementById('resource-location').value = leave.location;
        document.getElementById('capacity').value = leave.capacity;
        document.getElementById('it1-leave').value = leave.it1Leave;
        document.getElementById('it2-leave').value = leave.it2Leave;
        document.getElementById('it3-leave').value = leave.it3Leave;
        document.getElementById('it4-leave').value = leave.it4Leave;
        document.getElementById('it5-leave').value = leave.it5Leave;
        document.getElementById('it6-leave').value = leave.it6Leave;

        // Enable update button
        document.getElementById('update-leave-btn').disabled = false;
        selectedLeaveId = leaveId;

        // Scroll to form
        document.getElementById('leave-form').scrollIntoView({ behavior: 'smooth' });
    }
}

// Update leave entry
function updateLeaveEntry() {
    // Trigger form submit to handle update
    document.getElementById('leave-form').dispatchEvent(new Event('submit'));
}

// Delete leave entry
function deleteLeaveEntry(e) {
    const leaveId = e.currentTarget.getAttribute('data-id');
    
    // Confirm deletion
    if (confirm('Are you sure you want to delete this leave entry?')) {
        // Find index of leave entry
        const leaveIndex = appData.leaves[currentPI].findIndex(l => l.id === leaveId);
        
        if (leaveIndex !== -1) {
            // Remove leave entry
            appData.leaves[currentPI].splice(leaveIndex, 1);
            
            // Save data
            saveDataToStorage();
            
            // Update UI
            updateLeaveTable();
            
            // Update filter dropdowns
            populateFilterDropdowns();
            
            // Display updated entered leaves
            displayEnteredLeavesBelow();
            
            // Reset selected leave id if it was selected
            if (selectedLeaveId === leaveId) {
                selectedLeaveId = null;
                document.getElementById('leave-form').reset();
                document.getElementById('update-leave-btn').disabled = true;
            }
        }
    }
}

// Find leave entry by ID
function findLeaveById(id) {
    const leaves = appData.leaves[currentPI] || [];
    return leaves.find(leave => leave.id === id);
}

// Generate unique ID for new leave entries
function generateId() {
    return 'leave_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
}

// Save data to localStorage
function saveDataToStorage() {
    localStorage.setItem('appData', JSON.stringify(appData));
}

// Reset all filters
function resetFilters() {
    document.getElementById('resource-search').value = '';
    document.getElementById('location-filter').value = 'all';
    document.getElementById('team-filter').value = 'all';
    filterLeaveTable();
}