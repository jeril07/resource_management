// Define your Power Automate URLs for Iteration operations
const ITERATION_CREATE_URL = "https://prod-94.westeurope.logic.azure.com:443/workflows/24e5973465674a0b9df26c28e86e5329/triggers/manual/paths/invoke?api-version=2016-06-01&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=olTlCF584z-qAx1YJwbrcKiTji4Azg42safYUe68_Ho";
const ITERATION_FETCH_URL = "https://prod-156.westeurope.logic.azure.com:443/workflows/cee8d6a7bc6f46b7b8f0c0bc310df9df/triggers/manual/paths/invoke?api-version=2016-06-01&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=kMCpayx-vFyKDnbG5uKPU52TmrvqFJ5tYDffbqpOVl4";
const ITERATION_UPDATE_URL = "https://prod-173.westeurope.logic.azure.com:443/workflows/a3f97970cd42415bab1aac727c9351bd/triggers/manual/paths/invoke?api-version=2016-06-01&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=Czzp4HF793GIQSzPsmpVaM-sUc0CVqRQnTksW57TMGo";
const ITERATION_DELETE_URL = "https://prod-186.westeurope.logic.azure.com:443/workflows/1a0184f07f1542c9978c00de56956cb0/triggers/manual/paths/invoke?api-version=2016-06-01&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=2ftYhgeQxWGDjep1SBioZhtVXlTEgj2B7nOaD7cG6M4";

let selectedIterationId = null;
let allIterationData = []; // Store all fetched iteration data

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    console.log("Iteration form JS loaded.");

    // Form submission handler
    const form = document.getElementById("iteration-form");
    if (form) {
        form.addEventListener("submit", async function (e) {
            e.preventDefault();

            // Get form values with validation
            const it1Days = validateAndParseFloat(document.getElementById('it1-days').value);
            const it2Days = validateAndParseFloat(document.getElementById('it2-days').value);
            const it3Days = validateAndParseFloat(document.getElementById('it3-days').value);
            const it4Days = validateAndParseFloat(document.getElementById('it4-days').value);
            const it5Days = validateAndParseFloat(document.getElementById('it5-days').value);
            const it6Days = validateAndParseFloat(document.getElementById('it6-days').value);

            // Validate all inputs
            if (it1Days === null || it2Days === null || it3Days === null || 
                it4Days === null || it5Days === null || it6Days === null) {
                alert('Please enter valid numbers for all iteration days.');
                return;
            }

            // Check for duplicate PI entry (only for new entries)
            if (!selectedIterationId && isDuplicatePI(currentPI)) {
                alert(`Iteration data for PI-${currentPI} already exists. Please edit the existing entry instead of creating a new one.`);
                return;
            }

            const payload = {
                id: selectedIterationId || "iteration_" + Date.now(),
                pi: "PI-" + String(currentPI),
                it1Days,
                it2Days,
                it3Days,
                it4Days,
                it5Days,
                it6Days,
                action: selectedIterationId ? "update" : "create"
            };

            console.log("Submitting iteration data to Power Automate:", payload);

            // Determine which URL to use
            const targetUrl = selectedIterationId ? ITERATION_UPDATE_URL : ITERATION_CREATE_URL;
            console.log("Using URL:", targetUrl);
            console.log("Action:", selectedIterationId ? "update" : "create");

            try {
                const response = await fetch(targetUrl, {
                    method: "POST",
                    headers: { 
                        "Content-Type": "application/json",
                        "Accept": "application/json"
                    },
                    body: JSON.stringify(payload)
                });

                const responseBody = await response.text();
                console.log("Power Automate response status:", response.status);
                console.log("Power Automate response:", responseBody);

                // Handle different response scenarios
                if (response.status === 502) {
                    alert("Power Automate flow timed out (502 Bad Gateway). This might be a flow configuration issue. Please check your flow and try again.");
                    console.error("502 Error - Check your Power Automate flow configuration");
                    return;
                } else if (response.status === 400) {
                    throw new Error(`Bad Request (400): Check your flow's trigger schema and payload format`);
                } else if (response.status === 404) {
                    throw new Error(`Flow Not Found (404): Check your Power Automate URL`);
                } else if (!response.ok) {
                    throw new Error(`HTTP ${response.status}: ${responseBody}`);
                }

                // Try to parse response to check for errors
                try {
                    const responseJson = JSON.parse(responseBody);
                    if (responseJson.error) {
                        throw new Error(`Power Automate Error: ${responseJson.error.message || responseJson.error.code}`);
                    }
                    console.log("Parsed response:", responseJson);
                } catch (parseError) {
                    console.log("Response is not JSON, assuming success");
                }

                const action = selectedIterationId ? "updated" : "created";
                alert(`Iteration data ${action} successfully!`);

                // Reset form and selected ID
                resetIterationForm();

                // Refresh the table after successful submission
                await fetchAndUpdateIterationTable();
            } catch (err) {
                console.error("Error triggering iteration flow:", err);
                alert(`Failed to process request: ${err.message}`);
            }
        });
    }

    // Update button handler
    const updateBtn = document.getElementById("update-iteration-btn");
    if (updateBtn) {
        updateBtn.addEventListener("click", function() {
            if (selectedIterationId) {
                document.getElementById("iteration-form").dispatchEvent(new Event('submit'));
            }
        });
    }

    // Initial load of data from Excel
    fetchAndUpdateIterationTable();
});

// Helper function to validate and parse float values
function validateAndParseFloat(value) {
    const cleanedValue = value.trim();
    
    if (cleanedValue === '' || isNaN(parseFloat(cleanedValue))) {
        return null;
    }
    
    const parsedValue = parseFloat(cleanedValue);
    return parsedValue >= 0 ? parsedValue : null; // Ensure non-negative values
}

// Function to reset form and UI state
function resetIterationForm() {
    document.getElementById("iteration-form").reset();
    selectedIterationId = null;
    
    // Reset button states
    const submitBtn = document.querySelector("#iteration-form button[type='submit']");
    const updateBtn = document.getElementById("update-iteration-btn");
    
    if (submitBtn) submitBtn.textContent = "Submit";
    if (updateBtn) updateBtn.disabled = true;
    
    // Reset form values to default
    document.getElementById("it1-days").value = "10";
    document.getElementById("it2-days").value = "10";
    document.getElementById("it3-days").value = "10";
    document.getElementById("it4-days").value = "10";
    document.getElementById("it5-days").value = "10";
    document.getElementById("it6-days").value = "10";
}

// Function to check for duplicate PI entry
function isDuplicatePI(pi) {
    const piString = `PI-${pi}`;
    return allIterationData.some(iteration => iteration.pi === piString);
}

// Helper function to safely parse numeric values from Excel data
function safeParseFloat(value, defaultValue = 10) {
    // Handle null, undefined, empty string cases
    if (value === null || value === undefined || value === '') {
        return defaultValue;
    }
    
    // Convert to string and trim whitespace
    const stringValue = String(value).trim();
    
    // Check if it's empty after trimming
    if (stringValue === '') {
        return defaultValue;
    }
    
    // Try to parse as float
    const parsed = parseFloat(stringValue);
    
    // Return parsed value if it's a valid number, otherwise return default
    return isNaN(parsed) ? defaultValue : parsed;
}

// Function to fetch iteration data from Excel via Power Automate
async function fetchIterationDataFromExcel() {
    try {
        console.log("Fetching iteration data from Excel...");
        
        const payload = {
            action: "fetch"
        };
        
        const response = await fetch(ITERATION_FETCH_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const responseText = await response.text();
        console.log("Raw iteration response from Power Automate:", responseText);
        
        let data;
        try {
            data = JSON.parse(responseText);
        } catch (jsonError) {
            console.error("Response is not valid JSON:", jsonError);
            
            if (responseText.includes('body(\'List') || responseText.includes('body("List')) {
                throw new Error("Power Automate flow is returning raw expression instead of parsed data. Please check your flow's Response action.");
            } else {
                throw new Error(`Invalid JSON response: ${responseText.substring(0, 100)}...`);
            }
        }
        
        console.log("Parsed iteration data:", data);
        
        // Handle different response structures
        if (Array.isArray(data)) {
            allIterationData = data;
            return data;
        } else if (data && data.value && Array.isArray(data.value)) {
            allIterationData = data.value;
            return data.value;
        } else if (data && typeof data === 'object') {
            const keys = Object.keys(data);
            for (let key of keys) {
                if (Array.isArray(data[key])) {
                    console.log(`Found array data in property: ${key}`);
                    allIterationData = data[key];
                    return data[key];
                }
            }
            allIterationData = [data];
            return [data];
        } else {
            console.warn("Unexpected iteration data structure:", data);
            allIterationData = [];
            return [];
        }
        
    } catch (error) {
        console.error("Error fetching iteration data from Excel:", error);
        alert(`Failed to fetch iteration data: ${error.message}`);
        allIterationData = [];
        return [];
    }
}

// Function to fetch data and update the table
async function fetchAndUpdateIterationTable() {
    try {
        const tableBody = document.getElementById('iteration-table-body');
        if (tableBody) {
            tableBody.innerHTML = '<tr><td colspan="8" style="text-align: center;">Loading...</td></tr>';
        }
        
        // Fetch data from Excel
        const iterationData = await fetchIterationDataFromExcel();
        
        // Filter data by current PI and update the table
        const filteredData = filterIterationDataByPI(iterationData, currentPI);
        updateIterationTableWithData(filteredData);
        
        // Load data into form if exists for current PI
        loadIterationDataIntoForm(filteredData);
        
    } catch (error) {
        console.error("Error in fetchAndUpdateIterationTable:", error);
        const tableBody = document.getElementById('iteration-table-body');
        if (tableBody) {
            tableBody.innerHTML = '<tr><td colspan="8" style="text-align: center; color: red;">Error loading data</td></tr>';
        }
    }
}

// Function to filter iteration data by PI
function filterIterationDataByPI(data, pi) {
    const piString = `PI-${pi}`;
    return data.filter(item => item.pi === piString);
}

// Function to normalize iteration data - FIXED VERSION
function normalizeIterationData(iteration) {
    console.log("Normalizing iteration data:", iteration);
    
    const normalized = {
        id: iteration.id || iteration.ItemInternalId || `iteration_${Date.now()}`,
        pi: iteration.pi || 'N/A',
        // Use the CORRECT field names from Excel: "it-1", "it-2", etc.
        it1Days: safeParseFloat(
            iteration['it-1'] || iteration['it1-days'] || iteration.it1Days || iteration.it1
        ),
        it2Days: safeParseFloat(
            iteration['it-2'] || iteration['it2-days'] || iteration.it2Days || iteration.it2
        ),
        it3Days: safeParseFloat(
            iteration['it-3'] || iteration['it3-days'] || iteration.it3Days || iteration.it3
        ),
        it4Days: safeParseFloat(
            iteration['it-4'] || iteration['it4-days'] || iteration.it4Days || iteration.it4
        ),
        it5Days: safeParseFloat(
            iteration['it-5'] || iteration['it5-days'] || iteration.it5Days || iteration.it5
        ),
        it6Days: safeParseFloat(
            iteration['it-6'] || iteration['it6-days'] || iteration.it6Days || iteration.it6
        ),
        ItemInternalId: iteration.ItemInternalId,
        originalId: iteration.id
    };
    
    console.log("Normalized iteration data:", normalized);
    return normalized;
}

// Function to display iteration data in the table
function updateIterationTableWithData(iterations) {
    const tableBody = document.getElementById('iteration-table-body');
    if (!tableBody) {
        console.error("Iteration table body element not found");
        return;
    }
    
    tableBody.innerHTML = '';
    
    if (!iterations || iterations.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="8" style="text-align: center;">No iteration data found for this PI</td></tr>';
        return;
    }

    iterations.forEach(iteration => {
        const normalizedIteration = normalizeIterationData(iteration);
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${normalizedIteration.pi}</td>
            <td>${normalizedIteration.it1Days.toFixed(2)}</td>
            <td>${normalizedIteration.it2Days.toFixed(2)}</td>
            <td>${normalizedIteration.it3Days.toFixed(2)}</td>
            <td>${normalizedIteration.it4Days.toFixed(2)}</td>
            <td>${normalizedIteration.it5Days.toFixed(2)}</td>
            <td>${normalizedIteration.it6Days.toFixed(2)}</td>
            <td>
                <button class="action-btn edit-btn" data-id="${normalizedIteration.originalId || normalizedIteration.id}" data-internal-id="${normalizedIteration.ItemInternalId}">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="action-btn delete-btn" data-id="${normalizedIteration.originalId || normalizedIteration.id}" data-internal-id="${normalizedIteration.ItemInternalId}">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        `;
        tableBody.appendChild(row);
    });

    // Attach event listeners to the new buttons
    document.querySelectorAll('.edit-btn').forEach(btn => btn.addEventListener('click', editIterationEntry));
    document.querySelectorAll('.delete-btn').forEach(btn => btn.addEventListener('click', deleteIterationEntry));
}

// Function to load iteration data into form
function loadIterationDataIntoForm(iterations) {
    if (iterations && iterations.length > 0) {
        const iteration = normalizeIterationData(iterations[0]); // Take the first (should be only one per PI)
        
        console.log("Loading iteration data into form:", iteration);
        
        // Populate form with iteration data
        document.getElementById('it1-days').value = iteration.it1Days;
        document.getElementById('it2-days').value = iteration.it2Days;
        document.getElementById('it3-days').value = iteration.it3Days;
        document.getElementById('it4-days').value = iteration.it4Days;
        document.getElementById('it5-days').value = iteration.it5Days;
        document.getElementById('it6-days').value = iteration.it6Days;
        
        // Set the selected ID for updates
        selectedIterationId = iteration.originalId || iteration.id;
        
        // Enable update button and change submit button text
        const submitBtn = document.querySelector("#iteration-form button[type='submit']");
        const updateBtn = document.getElementById("update-iteration-btn");
        
        if (submitBtn) submitBtn.textContent = "Update";
        if (updateBtn) updateBtn.disabled = false;
    } else {
        // Reset form if no data for current PI
        resetIterationForm();
    }
}

// Function to handle PI change
function onIterationPIChange(newPI) {
    currentPI = newPI;
    console.log("Iteration PI changed to:", currentPI);
    
    // Update the PI display
    const currentPIElement = document.getElementById('current-pi-iteration');
    if (currentPIElement) {
        currentPIElement.textContent = currentPI;
    }
    
    // Filter and display data for the new PI
    const filteredData = filterIterationDataByPI(allIterationData, currentPI);
    updateIterationTableWithData(filteredData);
    
    // Load data into form for the new PI
    loadIterationDataIntoForm(filteredData);
}

// Function to find iteration by ID
function findIterationById(id) {
    const iteration = allIterationData.find(i => i.id === id || i.ItemInternalId === id);
    return iteration ? normalizeIterationData(iteration) : null;
}

// Edit iteration entry function
function editIterationEntry(event) {
    const btn = event.target.closest('button');
    const id = btn.getAttribute('data-id');
    const internalId = btn.getAttribute('data-internal-id');
    
    const iteration = allIterationData.find(i => 
        i.id === id || i.ItemInternalId === id || i.ItemInternalId === internalId
    );
    
    if (iteration) {
        const normalized = normalizeIterationData(iteration);
        console.log("Editing iteration:", normalized);
        
        selectedIterationId = iteration.id || id;
        console.log("Selected Iteration ID for update:", selectedIterationId);
        
        // Populate form with iteration data
        document.getElementById('it1-days').value = normalized.it1Days;
        document.getElementById('it2-days').value = normalized.it2Days;
        document.getElementById('it3-days').value = normalized.it3Days;
        document.getElementById('it4-days').value = normalized.it4Days;
        document.getElementById('it5-days').value = normalized.it5Days;
        document.getElementById('it6-days').value = normalized.it6Days;
        
        // Update button states
        const submitBtn = document.querySelector("#iteration-form button[type='submit']");
        const updateBtn = document.getElementById("update-iteration-btn");
        
        if (submitBtn) submitBtn.textContent = "Update";
        if (updateBtn) updateBtn.disabled = false;
        
        // Scroll to form
        document.getElementById('iteration-form').scrollIntoView({ behavior: 'smooth' });
    } else {
        alert("Iteration entry not found!");
    }
}

// Delete iteration entry function
async function deleteIterationEntry(event) {
    const btn = event.target.closest('button');
    const id = btn.getAttribute('data-id');
    const internalId = btn.getAttribute('data-internal-id');
    
    const iteration = allIterationData.find(i => 
        i.id === id || i.ItemInternalId === id || i.ItemInternalId === internalId
    );
    
    if (iteration) {
        const normalized = normalizeIterationData(iteration);
        
        if (confirm(`Are you sure you want to delete the iteration data for ${normalized.pi}?`)) {
            try {
                console.log("Deleting iteration:", normalized);
                
                const deleteId = iteration.id || id;
                console.log("Using delete ID:", deleteId);
                
                const payload = {
                    id: deleteId,
                    action: "delete"
                };
                
                console.log("Delete iteration payload:", payload);
                
                const response = await fetch(ITERATION_DELETE_URL, {
                    method: "POST",
                    headers: { 
                        "Content-Type": "application/json",
                        "Accept": "application/json"
                    },
                    body: JSON.stringify(payload)
                });
                
                const responseBody = await response.text();
                console.log("Delete iteration response status:", response.status);
                console.log("Delete iteration response:", responseBody);
                
                if (response.status === 502) {
                    alert("Delete operation timed out (502 Bad Gateway). This might be a flow configuration issue.");
                    return;
                } else if (response.status === 400) {
                    throw new Error(`Bad Request (400): Check if the ID exists in Excel`);
                } else if (response.status === 404) {
                    throw new Error(`Record not found (404): The entry with ID "${deleteId}" was not found`);
                } else if (!response.ok) {
                    throw new Error(`Delete failed with status: ${response.status} - ${responseBody}`);
                }
                
                try {
                    const responseJson = JSON.parse(responseBody);
                    if (responseJson.error) {
                        throw new Error(`Power Automate Error: ${responseJson.error.message || responseJson.error.code}`);
                    }
                    console.log("Delete successful, parsed response:", responseJson);
                } catch (parseError) {
                    console.log("Delete response is not JSON, assuming success");
                }
                
                alert("Iteration data deleted successfully!");
                await fetchAndUpdateIterationTable();
                
            } catch (error) {
                console.error("Error deleting iteration:", error);
                alert(`Failed to delete iteration data: ${error.message}`);
            }
        }
    } else {
        alert("Iteration entry not found!");
    }
}

// Function to refresh iteration data
async function refreshIterationData() {
    console.log("Refreshing iteration data...");
    await fetchAndUpdateIterationTable();
}

// Original function for backward compatibility
function updateIterationTable() {
    fetchAndUpdateIterationTable();
}

// Make functions available globally for integration with main.js
window.iterationFormFunctions = {
    onIterationPIChange,
    refreshIterationData,
    updateIterationTable,
    fetchAndUpdateIterationTable
};