// Iteration form and table management

// Initialize iteration form and table when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Iteration form submission
    document.getElementById('iteration-form').addEventListener('submit', handleIterationFormSubmit);
    
    // Iteration update button
    document.getElementById('update-iteration-btn').addEventListener('click', updateIterationEntry);
    
    // Initialize the iteration table
    updateIterationTable();
    
    // Check if iteration data exists for current PI and populate form
    loadIterationData();
});

function handleIterationFormSubmit(e) {
    e.preventDefault();
    
    // Get form values and validate they are valid numbers
    const it1 = validateAndParseFloat(document.getElementById('it1-days').value);
    const it2 = validateAndParseFloat(document.getElementById('it2-days').value);
    const it3 = validateAndParseFloat(document.getElementById('it3-days').value);
    const it4 = validateAndParseFloat(document.getElementById('it4-days').value);
    const it5 = validateAndParseFloat(document.getElementById('it5-days').value);
    const it6 = validateAndParseFloat(document.getElementById('it6-days').value);
    
    // If any validation failed, stop the submission
    if (it1 === null || it2 === null || it3 === null || it4 === null || it5 === null || it6 === null) {
        alert('Please enter valid numbers for all iteration days.');
        return;
    }
    
    // Create or update iteration data
    if (!appData.iterations[currentPI]) {
        appData.iterations[currentPI] = {};
    }
    
    // Update iteration data
    appData.iterations[currentPI] = {
        it1,
        it2,
        it3,
        it4,
        it5,
        it6
    };
    
    // Save data
    saveDataToStorage();
    
    // Update UI
    updateIterationTable();
    updateLeaveTable(); // Update leave table as iteration data affects calculations
    
    // Enable update button
    document.getElementById('update-iteration-btn').disabled = false;
    
    // Show confirmation message
    alert('Iteration data saved successfully!');
}

// Helper function to validate and parse float values
function validateAndParseFloat(value) {
    // Remove any non-numeric characters except decimal point
    const cleanedValue = value.trim();
    
    // Check if the value is empty or not a valid number
    if (cleanedValue === '' || isNaN(parseFloat(cleanedValue))) {
        return null;
    }
    
    return parseFloat(cleanedValue);
}

// Update iteration entry
function updateIterationEntry() {
    // Simply resubmit the form
    document.getElementById('iteration-form').dispatchEvent(new Event('submit'));
}

// Update iteration table with current data
function updateIterationTable() {
    const tableBody = document.getElementById('iteration-table-body');
    tableBody.innerHTML = '';
    
    // Get iteration data for current PI
    const iteration = appData.iterations[currentPI];
    
    if (iteration) {
        const row = document.createElement('tr');
        
        row.innerHTML = `
            <td>PI-${currentPI}</td>
            <td>${iteration.it1.toFixed(2)}</td>
            <td>${iteration.it2.toFixed(2)}</td>
            <td>${iteration.it3.toFixed(2)}</td>
            <td>${iteration.it4.toFixed(2)}</td>
            <td>${iteration.it5.toFixed(2)}</td>
            <td>${iteration.it6.toFixed(2)}</td>
            <td>
                <button class="action-btn edit-btn">
                    <i class="fas fa-edit"></i>
                </button>
            </td>
        `;
        
        tableBody.appendChild(row);
        
        // Add event listener to edit button
        row.querySelector('.edit-btn').addEventListener('click', () => {
            // Scroll to form
            document.getElementById('iteration-form').scrollIntoView({ behavior: 'smooth' });
        });
    }
}

// Load iteration data into form
function loadIterationData() {
    // Get iteration data for current PI
    const iteration = appData.iterations[currentPI];
    
    if (iteration) {
        // Populate form with iteration data
        document.getElementById('it1-days').value = iteration.it1;
        document.getElementById('it2-days').value = iteration.it2;
        document.getElementById('it3-days').value = iteration.it3;
        document.getElementById('it4-days').value = iteration.it4;
        document.getElementById('it5-days').value = iteration.it5;
        document.getElementById('it6-days').value = iteration.it6 || 10; // Default to 10 if not set
        
        // Enable update button
        document.getElementById('update-iteration-btn').disabled = false;
    } else {
        // Reset form and disable update button
        document.getElementById('iteration-form').reset();
        document.getElementById('update-iteration-btn').disabled = true;
    }
}
