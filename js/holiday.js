// Define your Power Automate URLs
const POWER_AUTOMATE_URL = "https://prod-205.westeurope.logic.azure.com/workflows/30481fb506ec487aa430d0d12da9ec5a/triggers/manual/paths/invoke?api-version=2016-06-01&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=NZmryqrnvEYl6CFFOd_La3w1bZDVygUEKJfjn0IgNtk";
const FETCH_DATA_URL = "https://prod-184.westeurope.logic.azure.com:443/workflows/982f24c1d289461a90fd9d05f78a5619/triggers/manual/paths/invoke?api-version=2016-06-01&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=cooGgwTpXxPxJcfdM6CwyQK_naLmq-zIR-VWVlAMwJ4";
const UPDATE_URL = "https://prod-230.westeurope.logic.azure.com:443/workflows/e9c54b29f4d448289c469fdc0c07c2b1/triggers/manual/paths/invoke?api-version=2016-06-01&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=VbFT4R-DtR1uFe83Rdh8XDLMKXzcabM6xVYq8a5lbv0";
const DELETE_URL = "https://prod-30.westeurope.logic.azure.com:443/workflows/5c239210089346ffb0f60d3b3d485f3f/triggers/manual/paths/invoke?api-version=2016-06-01&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=meaAZZM428WFVe1IPbPZbPi3mf2_rjOBrRtlGZuBPxI";
 
let selectedHolidayId = null;
let allHolidayData = []; // Store all fetched data
 
// Optional: Fallback for currentPI
currentPI = typeof currentPI !== 'undefined' ? currentPI : 1;
 
document.addEventListener("DOMContentLoaded", () => {
    console.log("Holiday form JS loaded.");
 
    // Submit handler
    const form = document.getElementById("holiday-form");
    if (form) {
        form.addEventListener("submit", async function (e) {
            e.preventDefault();
 
    // Get form values with validation
    const location = document.getElementById("location").value;
    
    // Validate for duplicate location within the same PI
    if (!selectedHolidayId && isDuplicateLocation(location, currentPI)) {
        alert(`A holiday entry for ${location} already exists in PI-${currentPI}. Please choose a different location or edit the existing entry.`);
        return;
    }
            const it1 = parseInt(document.getElementById("it1").value) || 0;
            const it2 = parseInt(document.getElementById("it2").value) || 0;
            const it3 = parseInt(document.getElementById("it3").value) || 0;
            const it4 = parseInt(document.getElementById("it4").value) || 0;
            const it5 = parseInt(document.getElementById("it5").value) || 0;
            const it6 = parseInt(document.getElementById("it6").value) || 0;
 
            const payload = {
                id: selectedHolidayId || "entry_" + Date.now(),
                pi: "PI-" + String(currentPI),
                location: location,
                it1,
                it2,
                it3,
                it4,
                it5,
                it6,
                action: selectedHolidayId ? "update" : "create"
            };
 
            console.log("Submitting form data to Power Automate:", payload);
 
            // Determine which URL to use
            const targetUrl = selectedHolidayId ? UPDATE_URL : POWER_AUTOMATE_URL;
            console.log("Using URL:", targetUrl);
            console.log("Action:", selectedHolidayId ? "update" : "create");
 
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
                    console.error("502 Error - Possible causes:");
                    console.error("1. Flow is taking too long to execute");
                    console.error("2. Flow has an error or infinite loop");
                    console.error("3. Excel connection timeout");
                    console.error("4. Missing Response action in the flow");
                    
                    // Don't refresh automatically for 502 errors during updates
                    // as this indicates a flow problem, not a successful operation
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
                    // If it's not JSON, that's usually fine for successful operations
                    console.log("Response is not JSON, assuming success");
                }
 
                const action = selectedHolidayId ? "updated" : "created";
                alert(`Holiday entry ${action} successfully!`);
                
                // Reset form and selected ID
                resetForm();
                
                // Refresh the table after successful submission
                await fetchAndUpdateHolidayTable();
            } catch (err) {
                console.error("Error triggering flow:", err);
                alert(`Failed to process request: ${err.message}`);
                
                // Only refresh for timeout errors, not configuration errors
                if (err.message.includes("502") && err.message.includes("timeout")) {
                    setTimeout(async () => {
                        await fetchAndUpdateHolidayTable();
                    }, 2000);
                }
            }
        });
    }
    
    // Update button handler
    const updateBtn = document.getElementById("update-holiday-btn");
    if (updateBtn) {
        updateBtn.addEventListener("click", function() {
            if (selectedHolidayId) {
                // Trigger form submission
                document.getElementById("holiday-form").dispatchEvent(new Event('submit'));
            }
        });
    }
    
    // Initial load of data from Excel
    fetchAndUpdateHolidayTable();
});

// Function to reset form and UI state
function resetForm() {
    document.getElementById("holiday-form").reset();
    selectedHolidayId = null;
    
    // Reset button states
    const submitBtn = document.querySelector("#holiday-form button[type='submit']");
    const updateBtn = document.getElementById("update-holiday-btn");
    
    if (submitBtn) submitBtn.textContent = "Submit";
    if (updateBtn) updateBtn.disabled = true;
    
    // Reset form values to default
    document.getElementById("it1").value = "0";
    document.getElementById("it2").value = "0";
    document.getElementById("it3").value = "0";
    document.getElementById("it4").value = "0";
    document.getElementById("it5").value = "0";
    document.getElementById("it6").value = "0";
}

// Function to fetch data from Excel via Power Automate
async function fetchHolidayDataFromExcel() {
    try {
        console.log("Fetching holiday data from Excel...");
        
        const payload = {
            action: "fetch"
        };
        
        const response = await fetch(FETCH_DATA_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        // Get the response as text first to see what we're getting
        const responseText = await response.text();
        console.log("Raw response from Power Automate:", responseText);
        
        // Try to parse as JSON
        let data;
        try {
            data = JSON.parse(responseText);
        } catch (jsonError) {
            console.error("Response is not valid JSON:", jsonError);
            console.log("Response text:", responseText);
            
            // Check if the response contains common Power Automate patterns
            if (responseText.includes('body(\'List') || responseText.includes('body("List')) {
                throw new Error("Power Automate flow is returning raw expression instead of parsed data. Please check your flow's Response action.");
            } else if (responseText.includes('<!DOCTYPE html') || responseText.includes('<html')) {
                throw new Error("Power Automate flow is returning HTML instead of JSON. Please check your flow configuration.");
            } else {
                throw new Error(`Invalid JSON response: ${responseText.substring(0, 100)}...`);
            }
        }
        
        console.log("Parsed holiday data:", data);
        
        // Handle different response structures from Power Automate
        if (Array.isArray(data)) {
            allHolidayData = data;
            return data;
        } else if (data && data.value && Array.isArray(data.value)) {
            // SharePoint/Excel online often returns data in a 'value' property
            allHolidayData = data.value;
            return data.value;
        } else if (data && typeof data === 'object') {
            // If it's an object, try to find the array of holidays
            const keys = Object.keys(data);
            for (let key of keys) {
                if (Array.isArray(data[key])) {
                    console.log(`Found array data in property: ${key}`);
                    allHolidayData = data[key];
                    return data[key];
                }
            }
            // If no array found, return the object wrapped in an array
            allHolidayData = [data];
            return [data];
        } else {
            console.warn("Unexpected data structure:", data);
            allHolidayData = [];
            return [];
        }
        
    } catch (error) {
        console.error("Error fetching holiday data from Excel:", error);
        alert(`Failed to fetch holiday data: ${error.message}`);
        allHolidayData = [];
        return [];
    }
}

// Function to fetch data and update the table
async function fetchAndUpdateHolidayTable() {
    try {
        // Show loading indicator if you have one
        const tableBody = document.getElementById('holiday-table-body');
        if (tableBody) {
            tableBody.innerHTML = '<tr><td colspan="9" style="text-align: center;">Loading...</td></tr>';
        }
        
        // Fetch data from Excel
        const holidayData = await fetchHolidayDataFromExcel();
        
        // Filter data by current PI and update the table
        const filteredData = filterDataByPI(holidayData, currentPI);
        updateHolidayTableWithData(filteredData);
        
    } catch (error) {
        console.error("Error in fetchAndUpdateHolidayTable:", error);
        const tableBody = document.getElementById('holiday-table-body');
        if (tableBody) {
            tableBody.innerHTML = '<tr><td colspan="9" style="text-align: center; color: red;">Error loading data</td></tr>';
        }
    }
}

// Function to check for duplicate location within the same PI
function isDuplicateLocation(location, pi) {
    const piString = `PI-${pi}`;
    return allHolidayData.some(holiday => 
        holiday.pi === piString && 
        holiday.location === location
    );
}

// Function to filter data by PI
function filterDataByPI(data, pi) {
    const piString = `PI-${pi}`;
    return data.filter(item => item.pi === piString);
}

// Function to normalize property names and values
function normalizeHolidayData(holiday) {
    return {
        // Keep the original ID structure - prefer the original id field
        id: holiday.id || holiday.ItemInternalId || `entry_${Date.now()}`,
        pi: holiday.pi || 'N/A',
        location: holiday.location || 'N/A',
        // Map the hyphenated property names to regular ones and convert strings to numbers
        it1: parseInt(holiday['it-1'] || holiday.it1 || 0),
        it2: parseInt(holiday['it-2'] || holiday.it2 || 0),
        it3: parseInt(holiday['it-3'] || holiday.it3 || 0),
        it4: parseInt(holiday['it-4'] || holiday.it4 || 0),
        it5: parseInt(holiday['it-5'] || holiday.it5 || 0),
        it6: parseInt(holiday['it-6'] || holiday.it6 || 0),
        ItemInternalId: holiday.ItemInternalId, // Keep for reference
        originalId: holiday.id // Keep the original ID separate
    };
}

// Updated function to display holiday data in the table
function updateHolidayTableWithData(holidays) {
    const tableBody = document.getElementById('holiday-table-body');
    if (!tableBody) {
        console.error("Table body element not found");
        return;
    }
    
    tableBody.innerHTML = '';
    
    if (!holidays || holidays.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="9" style="text-align: center;">No holiday data found for this PI</td></tr>';
        return;
    }

    holidays.forEach(holiday => {
        const normalizedHoliday = normalizeHolidayData(holiday);
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${normalizedHoliday.pi}</td>
            <td>${normalizedHoliday.location}</td>
            <td>${normalizedHoliday.it1}</td>
            <td>${normalizedHoliday.it2}</td>
            <td>${normalizedHoliday.it3}</td>
            <td>${normalizedHoliday.it4}</td>
            <td>${normalizedHoliday.it5}</td>
            <td>${normalizedHoliday.it6}</td>
            <td>
                <button class="action-btn edit-btn" data-id="${normalizedHoliday.id}" data-internal-id="${normalizedHoliday.ItemInternalId}">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="action-btn delete-btn" data-id="${normalizedHoliday.id}" data-internal-id="${normalizedHoliday.ItemInternalId}">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        `;
        tableBody.appendChild(row);
    });

    // Attach event listeners to the new buttons
    document.querySelectorAll('.edit-btn').forEach(btn => btn.addEventListener('click', editHolidayEntry));
    document.querySelectorAll('.delete-btn').forEach(btn => btn.addEventListener('click', deleteHolidayEntry));
}
 
// Original function kept for backward compatibility
function updateHolidayTable() {
    fetchAndUpdateHolidayTable();
}

// Function to refresh data (can be called from UI button)
async function refreshHolidayData() {
    console.log("Refreshing holiday data...");
    await fetchAndUpdateHolidayTable();
}

// Function to handle PI change
function onPIChange(newPI) {
    currentPI = newPI;
    console.log("PI changed to:", currentPI);
    
    // Update the PI display
    const currentPIElement = document.getElementById('current-pi');
    if (currentPIElement) {
        currentPIElement.textContent = currentPI;
    }
    
    // Filter and display data for the new PI
    const filteredData = filterDataByPI(allHolidayData, currentPI);
    updateHolidayTableWithData(filteredData);
    
    // Reset form when PI changes
    resetForm();
}

// Function to find holiday by ID from all data
function findHolidayById(id) {
    const holiday = allHolidayData.find(h => h.id === id || h.ItemInternalId === id);
    return holiday ? normalizeHolidayData(holiday) : null;
}

// Edit holiday entry function
function editHolidayEntry(event) {
    const btn = event.target.closest('button');
    const id = btn.getAttribute('data-id');
    const internalId = btn.getAttribute('data-internal-id');
    
    // Find holiday from all data
    const holiday = allHolidayData.find(h => 
        h.id === id || h.ItemInternalId === id || h.ItemInternalId === internalId
    );
    
    if (holiday) {
        const normalized = normalizeHolidayData(holiday);
        console.log("Editing holiday:", normalized);
        
        // Use the same ID that we're editing with - prefer the original id, fallback to ItemInternalId
        selectedHolidayId = holiday.id || holiday.ItemInternalId;
        
        console.log("Selected Holiday ID for update:", selectedHolidayId);
        
        // Populate form with holiday data for editing
        document.getElementById('location').value = normalized.location;
        document.getElementById('it1').value = normalized.it1;
        document.getElementById('it2').value = normalized.it2;
        document.getElementById('it3').value = normalized.it3;
        document.getElementById('it4').value = normalized.it4;
        document.getElementById('it5').value = normalized.it5;
        document.getElementById('it6').value = normalized.it6;
        
        // Update button states
        const submitBtn = document.querySelector("#holiday-form button[type='submit']");
        const updateBtn = document.getElementById("update-holiday-btn");
        
        if (submitBtn) submitBtn.textContent = "Update";
        if (updateBtn) updateBtn.disabled = false;
        
        // Scroll to form
        document.getElementById('holiday-form').scrollIntoView({ behavior: 'smooth' });
    } else {
        alert("Holiday entry not found!");
    }
}

// Delete holiday entry function
async function deleteHolidayEntry(event) {
    const btn = event.target.closest('button');
    const id = btn.getAttribute('data-id');
    const internalId = btn.getAttribute('data-internal-id');
    
    // Find holiday from all data
    const holiday = allHolidayData.find(h => 
        h.id === id || h.ItemInternalId === id || h.ItemInternalId === internalId
    );
    
    if (holiday) {
        const normalized = normalizeHolidayData(holiday);
        
        if (confirm(`Are you sure you want to delete the holiday entry for ${normalized.location}?`)) {
            try {
                console.log("Deleting holiday:", normalized);
                
                // Use the original ID (entry_*) for deletion, not ItemInternalId
                const deleteId = holiday.id || id;
                console.log("Using delete ID:", deleteId);
                
                const payload = {
                    id: deleteId,
                    action: "delete"
                };
                
                console.log("Delete payload:", payload);
                
                const response = await fetch(DELETE_URL, {
                    method: "POST",
                    headers: { 
                        "Content-Type": "application/json",
                        "Accept": "application/json"
                    },
                    body: JSON.stringify(payload)
                });
                
                const responseBody = await response.text();
                console.log("Delete response status:", response.status);
                console.log("Delete response:", responseBody);
                
                // Handle different response scenarios
                if (response.status === 502) {
                    alert("Delete operation timed out (502 Bad Gateway). This might be a flow configuration issue. Please check your delete flow.");
                    console.error("502 Error during delete - check your Power Automate delete flow");
                    return;
                } else if (response.status === 400) {
                    throw new Error(`Bad Request (400): Check if the ID exists in Excel or flow configuration`);
                } else if (response.status === 404) {
                    throw new Error(`Record not found (404): The entry with ID "${deleteId}" was not found in Excel`);
                } else if (!response.ok) {
                    throw new Error(`Delete failed with status: ${response.status} - ${responseBody}`);
                }
                
                // Try to parse response to check for errors
                try {
                    const responseJson = JSON.parse(responseBody);
                    if (responseJson.error) {
                        throw new Error(`Power Automate Error: ${responseJson.error.message || responseJson.error.code}`);
                    }
                    console.log("Delete successful, parsed response:", responseJson);
                } catch (parseError) {
                    // If it's not JSON, that's usually fine for successful operations
                    console.log("Delete response is not JSON, assuming success");
                }
                
                alert("Holiday entry deleted successfully!");
                await fetchAndUpdateHolidayTable();
                
            } catch (error) {
                console.error("Error deleting holiday:", error);
                alert(`Failed to delete holiday entry: ${error.message}`);
                
                // Don't auto-refresh for configuration errors
                if (error.message.includes("502") && error.message.includes("timeout")) {
                    setTimeout(async () => {
                        await fetchAndUpdateHolidayTable();
                    }, 2000);
                }
            }
        }
    } else {
        alert("Holiday entry not found!");
    }
}

// Make functions available globally for integration with main.js
window.holidayFormFunctions = {
    onPIChange,
    refreshHolidayData,
    updateHolidayTable,
    fetchAndUpdateHolidayTable
};