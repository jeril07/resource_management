// Holiday form and table management
let selectedHolidayId = null;

// Initialize holiday form and table when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Holiday form submission
    document.getElementById('holiday-form').addEventListener('submit', handleHolidayFormSubmit);
    
    // Holiday update button
    document.getElementById('update-holiday-btn').addEventListener('click', updateHolidayEntry);
    
    // Initialize the holiday table
    updateHolidayTable();
});

// Handle holiday form submission
function handleHolidayFormSubmit(e) {
    e.preventDefault();
    
    // Get form values
    const location = document.getElementById('holiday-location').value.trim();
    const it1 = parseInt(document.getElementById('it1-holiday').value) || 0;
    const it2 = parseInt(document.getElementById('it2-holiday').value) || 0;
    const it3 = parseInt(document.getElementById('it3-holiday').value) || 0;
    const it4 = parseInt(document.getElementById('it4-holiday').value) || 0;
    const it5 = parseInt(document.getElementById('it5-holiday').value) || 0;
    const it6 = parseInt(document.getElementById('it6-holiday').value) || 0;
    
    // Create holiday entry
    const holidayEntry = {
        id: generateId(),
        pi: currentPI,
        location,
        it1,
        it2,
        it3,
        it4,
        it5,
        it6
    };
    
    // Initialize holidays array for current PI if it doesn't exist
    if (!appData.holidays[currentPI]) {
        appData.holidays[currentPI] = [];
    }
    
    // Check if location already exists for this PI
    const existingLocationIndex = appData.holidays[currentPI].findIndex(
        h => h.location.toLowerCase() === location.toLowerCase()
    );
    
    if (existingLocationIndex >= 0) {
        // Show confirmation dialog
        if (confirm(`Location "${location}" already exists for PI-${currentPI}. Do you want to update it?`)) {
            appData.holidays[currentPI][existingLocationIndex] = holidayEntry;
        } else {
            return; // User cancelled
        }
    } else {
        // Add new holiday entry
        appData.holidays[currentPI].push(holidayEntry);
    }
    
    // Save data
    saveDataToStorage();
    
    // Update UI
    updateHolidayTable();
    updateLocationDropdown();
    
    // Reset form
    document.getElementById('holiday-form').reset();
    
    // Disable update button
    document.getElementById('update-holiday-btn').disabled = true;
    selectedHolidayId = null;
}

// Update holiday table with current data
function updateHolidayTable() {
    const tableBody = document.getElementById('holiday-table-body');
    tableBody.innerHTML = '';
    
    // Get holiday data for current PI
    const holidays = appData.holidays[currentPI] || [];
    
    // Add rows to table
    holidays.forEach(holiday => {
        const row = document.createElement('tr');
        
        row.innerHTML = `
            <td>PI-${holiday.pi}</td>
            <td>${holiday.location}</td>
            <td>${holiday.it1}</td>
            <td>${holiday.it2}</td>
            <td>${holiday.it3}</td>
            <td>${holiday.it4}</td>
            <td>${holiday.it5}</td>
            <td>${holiday.it6 || 0}</td>
            <td>
                <button class="action-btn edit-btn" data-id="${holiday.id}">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="action-btn delete-btn" data-id="${holiday.id}">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        `;
        
        tableBody.appendChild(row);
    });
    
    // Add event listeners to action buttons
    document.querySelectorAll('#holiday-table-body .edit-btn').forEach(btn => {
        btn.addEventListener('click', editHolidayEntry);
    });
    
    document.querySelectorAll('#holiday-table-body .delete-btn').forEach(btn => {
        btn.addEventListener('click', deleteHolidayEntry);
    });
}

// Edit holiday entry
function editHolidayEntry(e) {
    const holidayId = e.currentTarget.getAttribute('data-id');
    const holiday = findHolidayById(holidayId);
    
    if (holiday) {
        // Populate form with holiday data
        document.getElementById('holiday-location').value = holiday.location;
        document.getElementById('it1-holiday').value = holiday.it1;
        document.getElementById('it2-holiday').value = holiday.it2;
        document.getElementById('it3-holiday').value = holiday.it3;
        document.getElementById('it4-holiday').value = holiday.it4;
        document.getElementById('it5-holiday').value = holiday.it5;
        document.getElementById('it6-holiday').value = holiday.it6 || 0;
        
        // Enable update button
        document.getElementById('update-holiday-btn').disabled = false;
        
        // Store selected holiday ID
        selectedHolidayId = holidayId;
        
        // Scroll to form
        document.getElementById('holiday-form').scrollIntoView({ behavior: 'smooth' });
    }
}

// Update holiday entry
function updateHolidayEntry() {
    if (!selectedHolidayId) return;
    
    const holiday = findHolidayById(selectedHolidayId);
    if (!holiday) return;
    
    // Get form values
    const location = document.getElementById('holiday-location').value.trim();
    const it1 = parseInt(document.getElementById('it1-holiday').value) || 0;
    const it2 = parseInt(document.getElementById('it2-holiday').value) || 0;
    const it3 = parseInt(document.getElementById('it3-holiday').value) || 0;
    const it4 = parseInt(document.getElementById('it4-holiday').value) || 0;
    const it5 = parseInt(document.getElementById('it5-holiday').value) || 0;
    const it6 = parseInt(document.getElementById('it6-holiday').value) || 0;
    
    // Update holiday data
    holiday.location = location;
    holiday.it1 = it1;
    holiday.it2 = it2;
    holiday.it3 = it3;
    holiday.it4 = it4;
    holiday.it5 = it5;
    holiday.it6 = it6;
    
    // Save data
    saveDataToStorage();
    
    // Update UI
    updateHolidayTable();
    updateLocationDropdown();
    updateLeaveTable(); // Update leave table as holiday data affects calculations
    
    // Reset form
    document.getElementById('holiday-form').reset();
    
    // Disable update button
    document.getElementById('update-holiday-btn').disabled = true;
    selectedHolidayId = null;
}

// Delete holiday entry
function deleteHolidayEntry(e) {
    const holidayId = e.currentTarget.getAttribute('data-id');
    const holiday = findHolidayById(holidayId);
    
    if (holiday && confirm(`Are you sure you want to delete the holiday entry for ${holiday.location}?`)) {
        // Find index of holiday
        const index = appData.holidays[currentPI].findIndex(h => h.id === holidayId);
        
        // Remove holiday
        if (index !== -1) {
            appData.holidays[currentPI].splice(index, 1);
            
            // Save data
            saveDataToStorage();
            
            // Update UI
            updateHolidayTable();
            updateLocationDropdown();
            updateLeaveTable(); // Update leave table as holiday data affects calculations
            
            // If editing this holiday, reset form
            if (selectedHolidayId === holidayId) {
                document.getElementById('holiday-form').reset();
                document.getElementById('update-holiday-btn').disabled = true;
                selectedHolidayId = null;
            }
        }
    }
}

// Find holiday by ID
function findHolidayById(id) {
    const holidays = appData.holidays[currentPI] || [];
    return holidays.find(h => h.id === id);
}
