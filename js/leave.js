// Leave Management Module - Wrapped in IIFE to avoid global scope conflicts
(function() {
    'use strict';
    
    // Private variables (not global)
    let selectedLeaveId = null;
    let currentPage = 1;
    let currentEnteredLeavesPage = 1;
    const recordsPerPage = 5;
    const enteredLeavesPerPage = 5;

    // Private variable for current PI (should be set based on your application logic)
    let currentPI = 'PI1'; // This should be dynamically set based on your application

    // Private app data structure
    let appData = {
        leaves: {},
        holidays: {},
        iterations: {},
        capacity: {}
    };

    // Power Automate Flow URLs
    const POWER_AUTOMATE_URLS = {
        // Leave Entry Operations
        createLeave: "https://prod-214.westeurope.logic.azure.com:443/workflows/2fce4f7d94794474a43ea76418095671/triggers/manual/paths/invoke?api-version=2016-06-01&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=E-BS8dQc_fEGRGklAMFprCF-OljmyaHA_DLEzDozSno",
        updateLeave: "https://prod-xx.westeurope.logic.azure.com/workflows/update-leave-flow/triggers/manual/paths/invoke?api-version=2016-06-01&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=dummy-update-signature",
        deleteLeave: "https://prod-xx.westeurope.logic.azure.com/workflows/delete-leave-flow/triggers/manual/paths/invoke?api-version=2016-06-01&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=dummy-delete-signature",
        fetchLeaves: "https://prod-xx.westeurope.logic.azure.com/workflows/fetch-leaves-flow/triggers/manual/paths/invoke?api-version=2016-06-01&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=dummy-fetch-signature",
        
        // Capacity Table Operations
        createCapacity: "https://prod-xx.westeurope.logic.azure.com/workflows/create-capacity-flow/triggers/manual/paths/invoke?api-version=2016-06-01&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=dummy-capacity-signature",
        updateCapacity: "https://prod-xx.westeurope.logic.azure.com/workflows/update-capacity-flow/triggers/manual/paths/invoke?api-version=2016-06-01&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=dummy-capacity-update-signature",
        fetchCapacity: "https://prod-xx.westeurope.logic.azure.com/workflows/fetch-capacity-flow/triggers/manual/paths/invoke?api-version=2016-06-01&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=dummy-capacity-fetch-signature",
        
        // Data Fetching URLs (provided)
        fetchHolidays: "https://prod-184.westeurope.logic.azure.com:443/workflows/982f24c1d289461a90fd9d05f78a5619/triggers/manual/paths/invoke?api-version=2016-06-01&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=cooGgwTpXxPxJcfdM6CwyQK_naLmq-zIR-VWVlAMwJ4",
        fetchIterations: "https://prod-156.westeurope.logic.azure.com:443/workflows/cee8d6a7bc6f46b7b8f0c0bc310df9df/triggers/manual/paths/invoke?api-version=2016-06-01&sp=%2Ftriggers%2Fmanual%2Frun&sv=1.0&sig=kMCpayx-vFyKDnbG5uKPU52TmrvqFJ5tYDffbqpOVl4"
    };

    // Initialize leave form and table when DOM is loaded
    document.addEventListener('DOMContentLoaded', () => {
        // Create loading indicator if it doesn't exist
        createLoadingIndicator();
        
        // Create pagination containers
        createPaginationContainer();
        createEnteredLeavesPaginationContainer();
        
        // Event listeners
        const leaveForm = document.getElementById('leave-form');
        if (leaveForm) {
            leaveForm.addEventListener('submit', handleLeaveFormSubmit);
        }
        
        const updateBtn = document.getElementById('update-leave-btn');
        if (updateBtn) {
            updateBtn.addEventListener('click', updateLeaveEntry);
        }
        
        // Add resource button
        const addResourceBtn = document.getElementById('add-resource-btn');
        if (addResourceBtn) {
            addResourceBtn.addEventListener('click', resetForm);
        }
        
        // Search and filter event listeners
        const searchInput = document.getElementById('resource-search');
        if (searchInput) {
            searchInput.addEventListener('input', () => {
                currentPage = 1;
                filterLeaveTable();
            });
        }
        
        const locationFilter = document.getElementById('location-filter');
        if (locationFilter) {
            locationFilter.addEventListener('change', () => {
                currentPage = 1;
                filterLeaveTable();
            });
        }
        
        const teamFilter = document.getElementById('team-filter');
        if (teamFilter) {
            teamFilter.addEventListener('change', () => {
                currentPage = 1;
                filterLeaveTable();
            });
        }

        // Initialize the leave panel
        initializeLeavePanel();
    });

    // Create loading indicator
    function createLoadingIndicator() {
        if (!document.getElementById('loading-indicator')) {
            const loadingDiv = document.createElement('div');
            loadingDiv.id = 'loading-indicator';
            loadingDiv.className = 'loading-spinner';
            loadingDiv.innerHTML = '<div>Loading...</div>';
            loadingDiv.style.display = 'none';
            loadingDiv.style.position = 'fixed';
            loadingDiv.style.top = '50%';
            loadingDiv.style.left = '50%';
            loadingDiv.style.transform = 'translate(-50%, -50%)';
            loadingDiv.style.background = 'rgba(255, 255, 255, 0.9)';
            loadingDiv.style.padding = '20px';
            loadingDiv.style.borderRadius = '5px';
            loadingDiv.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.1)';
            loadingDiv.style.zIndex = '9999';
            document.body.appendChild(loadingDiv);
        }
    }

    // Initialize leave panel
    async function initializeLeavePanel() {
        currentPage = 1;
        currentEnteredLeavesPage = 1;
        
        showLoading(true);
        try {
            // Fetch all necessary data
            await Promise.all([
                fetchLeavesFromPowerAutomate(),
                fetchHolidaysData(),
                fetchIterationsData()
            ]);
            
            updateLeaveTable();
            displayEnteredLeavesBelow();
            populateFilterDropdowns();
        } catch (error) {
            console.error('Error initializing leave panel:', error);
            showErrorMessage('Error loading data. Please refresh the page.');
        } finally {
            showLoading(false);
        }
    }

    // Power Automate API Functions
    async function callPowerAutomate(url, method = 'POST', data = null) {
        try {
            console.log(`Making API call to: ${url}`, data); // Debug log
            
            const options = {
                method: method,
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json'
                }
            };
            
            if (data && method !== 'GET') {
                options.body = JSON.stringify(data);
            }
            
            const response = await fetch(url, options);
            
            console.log(`Response status: ${response.status}`); // Debug log
            
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            
            const result = await response.json();
            console.log('API Response:', result); // Debug log
            
            return result;
        } catch (error) {
            console.error('Power Automate API call failed:', error);
            throw error;
        }
    }

    // Fetch leaves from Power Automate
    async function fetchLeavesFromPowerAutomate() {
        try {
            const requestData = {
                pi: currentPI,
                action: "fetch_leaves"
            };
            
            const response = await callPowerAutomate(POWER_AUTOMATE_URLS.fetchLeaves, 'POST', requestData);
            
            if (response && response.leaves) {
                // Initialize appData.leaves if not exists
                if (!appData.leaves) {
                    appData.leaves = {};
                }
                appData.leaves[currentPI] = response.leaves;
            } else {
                // Initialize empty array if no data
                if (!appData.leaves) {
                    appData.leaves = {};
                }
                appData.leaves[currentPI] = [];
            }
            
            return response;
        } catch (error) {
            console.error('Error fetching leaves:', error);
            // Initialize empty array on error
            if (!appData.leaves) {
                appData.leaves = {};
            }
            appData.leaves[currentPI] = [];
            throw error;
        }
    }

    // Fetch holidays data - ENHANCED DEBUG VERSION
    async function fetchHolidaysData() {
        try {
            console.log('=== FETCHING HOLIDAYS DATA ===');
            console.log('Current PI:', currentPI);
            console.log('Holiday fetch URL:', POWER_AUTOMATE_URLS.fetchHolidays);
            
            const requestData = {
                pi: currentPI,
                action: "fetch_holidays"
            };
            
            console.log('Request data being sent:', requestData);
            
            // Test if the URL is reachable
            console.log('Making API call to Power Automate...');
            
            const response = await callPowerAutomate(POWER_AUTOMATE_URLS.fetchHolidays, 'POST', requestData);
            
            console.log('=== HOLIDAYS API RESPONSE ===');
            console.log('Full response received:', response);
            console.log('Response type:', typeof response);
            console.log('Response keys:', response ? Object.keys(response) : 'No response');
            
            // Check different possible response structures
            if (response) {
                console.log('Checking response.holidays:', response.holidays);
                console.log('Checking response.data:', response.data);
                console.log('Checking response.result:', response.result);
                console.log('Checking response.value:', response.value);
                console.log('Checking direct array:', Array.isArray(response) ? response : 'Not an array');
            }
            
            let holidaysData = null;
            
            // Try different response structures
            if (response && response.holidays) {
                holidaysData = response.holidays;
                console.log('Found holidays in response.holidays:', holidaysData);
            } else if (response && response.data) {
                holidaysData = response.data;
                console.log('Found holidays in response.data:', holidaysData);
            } else if (response && response.result) {
                holidaysData = response.result;
                console.log('Found holidays in response.result:', holidaysData);
            } else if (response && response.value) {
                holidaysData = response.value;
                console.log('Found holidays in response.value:', holidaysData);
            } else if (Array.isArray(response)) {
                holidaysData = response;
                console.log('Response is direct array:', holidaysData);
            } else {
                console.warn('No recognizable holidays data structure found in response');
                console.log('Please check your Power Automate flow output format');
            }
            
            if (holidaysData && Array.isArray(holidaysData) && holidaysData.length > 0) {
                if (!appData.holidays) {
                    appData.holidays = {};
                }
                appData.holidays[currentPI] = holidaysData;
                console.log('✅ Successfully stored holidays data:', appData.holidays[currentPI]);
                console.log('Number of holiday records:', holidaysData.length);
                console.log('Sample holiday record:', holidaysData[0]);
            } else {
                console.warn('❌ No valid holidays data received from API');
                console.log('Expected: Array of holiday objects');
                console.log('Received:', holidaysData);
                
                // Initialize empty array if no data
                if (!appData.holidays) {
                    appData.holidays = {};
                }
                appData.holidays[currentPI] = [];
                
                // Provide guidance
                console.log('🔧 TROUBLESHOOTING TIPS:');
                console.log('1. Check if your Power Automate flow is running');
                console.log('2. Verify the flow returns data in the expected format');
                console.log('3. Check if there are actual holiday records in your database for PI:', currentPI);
                console.log('4. Verify the flow URL is correct and accessible');
            }
            
            return response;
        } catch (error) {
            console.error('❌ ERROR FETCHING HOLIDAYS:', error);
            console.log('Error details:', {
                message: error.message,
                stack: error.stack,
                name: error.name
            });
            
            // Check if it's a network error
            if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
                console.log('🌐 NETWORK ERROR - Possible causes:');
                console.log('1. Power Automate flow URL is incorrect');
                console.log('2. Flow is not published or enabled');
                console.log('3. CORS issues (if running from different domain)');
                console.log('4. Network connectivity issues');
            }
            
            // Initialize empty array on error
            if (!appData.holidays) {
                appData.holidays = {};
            }
            appData.holidays[currentPI] = [];
            throw error;
        }
    }

// Fetch iterations data - ENHANCED DEBUG VERSION
    async function fetchIterationsData() {
        try {
            console.log('=== FETCHING ITERATIONS DATA ===');
            console.log('Current PI:', currentPI);
            console.log('Iterations fetch URL:', POWER_AUTOMATE_URLS.fetchIterations);
            
            const requestData = {
                pi: currentPI,
                action: "fetch_iterations"
            };
            
            console.log('Request data being sent:', requestData);
            
            const response = await callPowerAutomate(POWER_AUTOMATE_URLS.fetchIterations, 'POST', requestData);
            
            console.log('=== ITERATIONS API RESPONSE ===');
            console.log('Full response received:', response);
            console.log('Response type:', typeof response);
            console.log('Response is array:', Array.isArray(response));
            
            let iterationsData = null;
            let rawIterationRecord = null;
            
            // Handle different response structures
            if (Array.isArray(response)) {
                console.log('Response is an array with', response.length, 'items');
                console.log('Looking for PI:', currentPI);
                
                // Find the iteration record for current PI
                rawIterationRecord = response.find(item => {
                    console.log('Checking item:', item);
                    console.log('Item PI field:', item.pi);
                    // Handle different PI field formats
                    return item.pi === currentPI || 
                           item.pi === `PI-${currentPI.replace('PI', '')}` ||
                           item.pi === currentPI.replace('PI', '') ||
                           (currentPI === 'PI1' && (item.pi === 'PI-1' || item.pi === '1'));
                });
                
                console.log('Found iteration record for PI:', rawIterationRecord);
                
            } else if (response && response.iterations && Array.isArray(response.iterations)) {
                console.log('Response has iterations array');
                rawIterationRecord = response.iterations.find(item => 
                    item.pi === currentPI || 
                    item.pi === `PI-${currentPI.replace('PI', '')}` ||
                    item.pi === currentPI.replace('PI', '') ||
                    (currentPI === 'PI1' && (item.pi === 'PI-1' || item.pi === '1'))
                );
                
            } else if (response && response.data && Array.isArray(response.data)) {
                console.log('Response has data array');
                rawIterationRecord = response.data.find(item => 
                    item.pi === currentPI || 
                    item.pi === `PI-${currentPI.replace('PI', '')}` ||
                    item.pi === currentPI.replace('PI', '') ||
                    (currentPI === 'PI1' && (item.pi === 'PI-1' || item.pi === '1'))
                );
                
            } else if (response && typeof response === 'object' && !Array.isArray(response)) {
                // Check if response directly contains iteration properties
                if (response.it1 !== undefined || response.it2 !== undefined || 
                    response['it-1'] !== undefined || response['it1'] !== undefined) {
                    rawIterationRecord = response;
                    console.log('Response is direct iterations object:', rawIterationRecord);
                }
            }
            
            // Convert raw iteration record to expected format
            if (rawIterationRecord) {
                console.log('Converting iteration record:', rawIterationRecord);
                
                // Handle different property name formats
                iterationsData = {
                    it1: parseInt(rawIterationRecord.it1 || rawIterationRecord['it-1'] || rawIterationRecord.IT1 || 0),
                    it2: parseInt(rawIterationRecord.it2 || rawIterationRecord['it-2'] || rawIterationRecord.IT2 || 0),
                    it3: parseInt(rawIterationRecord.it3 || rawIterationRecord['it-3'] || rawIterationRecord.IT3 || 0),
                    it4: parseInt(rawIterationRecord.it4 || rawIterationRecord['it-4'] || rawIterationRecord.IT4 || 0),
                    it5: parseInt(rawIterationRecord.it5 || rawIterationRecord['it-5'] || rawIterationRecord.IT5 || 0),
                    it6: parseInt(rawIterationRecord.it6 || rawIterationRecord['it-6'] || rawIterationRecord.IT6 || 0)
                };
                
                console.log('Converted iterations data:', iterationsData);
                
                // Validate that we have valid numeric data
                const hasValidData = Object.values(iterationsData).some(val => !isNaN(val) && val > 0);
                
                if (hasValidData) {
                    if (!appData.iterations) {
                        appData.iterations = {};
                    }
                    appData.iterations[currentPI] = iterationsData;
                    console.log('✅ Successfully stored iterations data:', appData.iterations[currentPI]);
                    console.log('Iteration days breakdown:', {
                        'IT1': iterationsData.it1,
                        'IT2': iterationsData.it2,
                        'IT3': iterationsData.it3,
                        'IT4': iterationsData.it4,
                        'IT5': iterationsData.it5,
                        'IT6': iterationsData.it6
                    });
                } else {
                    console.warn('❌ Invalid iterations data - all values are 0 or NaN');
                    console.log('Raw record values:', {
                        'it1/it-1': rawIterationRecord.it1 || rawIterationRecord['it-1'],
                        'it2/it-2': rawIterationRecord.it2 || rawIterationRecord['it-2'],
                        'it3/it-3': rawIterationRecord.it3 || rawIterationRecord['it-3'],
                        'it4/it-4': rawIterationRecord.it4 || rawIterationRecord['it-4'],
                        'it5/it-5': rawIterationRecord.it5 || rawIterationRecord['it-5'],
                        'it6/it-6': rawIterationRecord.it6 || rawIterationRecord['it-6']
                    });
                    
                    if (!appData.iterations) {
                        appData.iterations = {};
                    }
                    appData.iterations[currentPI] = null;
                }
            } else {
                console.warn('❌ No iteration record found for PI:', currentPI);
                console.log('Available PIs in response:', 
                    Array.isArray(response) ? response.map(item => item.pi) : 'Response is not an array'
                );
                
                // Initialize null if no data
                if (!appData.iterations) {
                    appData.iterations = {};
                }
                appData.iterations[currentPI] = null;
                
                // Provide guidance
                console.log('🔧 TROUBLESHOOTING TIPS:');
                console.log('1. Check if your Power Automate flow is running');
                console.log('2. Verify there are iteration records in your database for PI:', currentPI);
                console.log('3. Check if the PI field in your database matches exactly:', currentPI);
                console.log('4. Available PIs in the response:', Array.isArray(response) ? response.map(item => item.pi).join(', ') : 'None found');
                console.log('5. Expected format: Array of objects with pi field matching your current PI');
            }
            
            return response;
        } catch (error) {
            console.error('❌ ERROR FETCHING ITERATIONS:', error);
            console.log('Error details:', {
                message: error.message,
                stack: error.stack,
                name: error.name
            });
            
            // Check if it's a network error
            if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
                console.log('🌐 NETWORK ERROR - Possible causes:');
                console.log('1. Power Automate iterations flow URL is incorrect');
                console.log('2. Flow is not published or enabled');
                console.log('3. CORS issues (if running from different domain)');
                console.log('4. Network connectivity issues');
            }
            
            // Initialize null on error
            if (!appData.iterations) {
                appData.iterations = {};
            }
            appData.iterations[currentPI] = null;
            throw error;
        }
    }

    // Create leave entry in Power Automate
    async function createLeaveInPowerAutomate(leaveData) {
        try {
            const requestData = {
                action: "create_leave",
                leave: leaveData
            };
            
            const response = await callPowerAutomate(POWER_AUTOMATE_URLS.createLeave, 'POST', requestData);
            return response;
        } catch (error) {
            console.error('Error creating leave:', error);
            throw error;
        }
    }

    // Update leave entry in Power Automate
    async function updateLeaveInPowerAutomate(leaveData) {
        try {
            const requestData = {
                action: "update_leave",
                leave: leaveData
            };
            
            const response = await callPowerAutomate(POWER_AUTOMATE_URLS.updateLeave, 'POST', requestData);
            return response;
        } catch (error) {
            console.error('Error updating leave:', error);
            throw error;
        }
    }

    // Delete leave entry in Power Automate
    async function deleteLeaveInPowerAutomate(leaveId) {
        try {
            const requestData = {
                action: "delete_leave",
                leaveId: leaveId,
                pi: currentPI
            };
            
            const response = await callPowerAutomate(POWER_AUTOMATE_URLS.deleteLeave, 'POST', requestData);
            return response;
        } catch (error) {
            console.error('Error deleting leave:', error);
            throw error;
        }
    }

    // Create or update capacity data in Power Automate
    async function saveCapacityToPowerAutomate(capacityData, isUpdate = false) {
        try {
            const requestData = {
                action: isUpdate ? "update_capacity" : "create_capacity",
                capacity: capacityData
            };
            
            const url = isUpdate ? POWER_AUTOMATE_URLS.updateCapacity : POWER_AUTOMATE_URLS.createCapacity;
            const response = await callPowerAutomate(url, 'POST', requestData);
            return response;
        } catch (error) {
            console.error('Error saving capacity:', error);
            throw error;
        }
    }

    // Handle leave form submission
    async function handleLeaveFormSubmit(e) {
        e.preventDefault();
        
        showLoading(true);
        
        try {
            // Get form values
            const formData = getFormData();
            
            // Validate form
            if (!validateForm(formData)) {
                showLoading(false);
                return;
            }
            
            console.log('Form data:', formData); // Debug log
            
            // Get holiday and iteration data
            const holidayData = getHolidayData(formData.location);
            const iterationData = getIterationData();
            
            console.log('Holiday data for location:', formData.location, holidayData); // Debug log
            console.log('Iteration data:', iterationData); // Debug log
            console.log('All holidays data:', appData.holidays[currentPI]); // Debug log
            
            if (!holidayData) {
                console.error(`No holiday data found for location: ${formData.location}`);
                console.log('Available holidays:', appData.holidays[currentPI]);
                showErrorMessage(`No holiday data found for location: ${formData.location}. Available locations: ${getAvailableLocations()}`);
                showLoading(false);
                return;
            }
            
            if (!iterationData) {
                console.error('No iteration data found');
                showErrorMessage('No iteration data found. Please set up iteration days first.');
                showLoading(false);
                return;
            }
            
            // Calculate capacity hours
            const capacityHours = calculateCapacityHours(formData, holidayData, iterationData);
            
            console.log('Calculated capacity hours:', capacityHours); // Debug log
            
            // Create leave entry object
            const leaveEntry = createLeaveEntry(formData, capacityHours);
            
            // Save to Power Automate
            let response;
            if (selectedLeaveId) {
                response = await updateLeaveInPowerAutomate(leaveEntry);
            } else {
                response = await createLeaveInPowerAutomate(leaveEntry);
            }
            
            if (response && response.success) {
                // Create capacity entry
                const capacityEntry = createCapacityEntry(leaveEntry, capacityHours);
                await saveCapacityToPowerAutomate(capacityEntry, selectedLeaveId !== null);
                
                // Update local data
                updateLocalData(leaveEntry);
                
                // Update UI
                await refreshUI();
                
                // Reset form
                resetForm();
                
                showSuccessMessage(selectedLeaveId ? 'Leave updated successfully!' : 'Leave created successfully!');
            } else {
                throw new Error('Failed to save leave entry');
            }
            
        } catch (error) {
            console.error('Error submitting form:', error);
            showErrorMessage('Error saving leave entry. Please try again.');
        } finally {
            showLoading(false);
        }
    }

    // Get form data
    function getFormData() {
        return {
            resourceName: document.getElementById('resource-name').value.trim(),
            team: document.getElementById('resource-team').value,
            location: document.getElementById('resource-location').value,
            capacity: parseInt(document.getElementById('capacity').value) || 100,
            it1Leave: parseInt(document.getElementById('it1-leave').value) || 0,
            it2Leave: parseInt(document.getElementById('it2-leave').value) || 0,
            it3Leave: parseInt(document.getElementById('it3-leave').value) || 0,
            it4Leave: parseInt(document.getElementById('it4-leave').value) || 0,
            it5Leave: parseInt(document.getElementById('it5-leave').value) || 0,
            it6Leave: parseInt(document.getElementById('it6-leave').value) || 0
        };
    }

    // Validate form data
    function validateForm(formData) {
        if (!formData.resourceName) {
            showErrorMessage('Please enter resource name.');
            return false;
        }
        
        if (!formData.location) {
            showErrorMessage('Please select a location.');
            return false;
        }
        
        if (!formData.team) {
            showErrorMessage('Please select a team.');
            return false;
        }
        
        return true;
    }

    // Get holiday data for location - IMPROVED VERSION WITH DEBUGGING
    function getHolidayData(location) {
        console.log('Looking for holiday data for location:', location); // Debug log
        
        const holidays = appData.holidays[currentPI] || [];
        console.log('Available holidays:', holidays); // Debug log
        
        // Try exact match first
        let holidayData = holidays.find(h => h.location === location);
        
        if (!holidayData) {
            // Try case-insensitive match
            holidayData = holidays.find(h => 
                h.location && h.location.toLowerCase() === location.toLowerCase()
            );
        }
        
        if (!holidayData) {
            // Try trimmed match (remove extra spaces)
            holidayData = holidays.find(h => 
                h.location && h.location.trim().toLowerCase() === location.trim().toLowerCase()
            );
        }
        
        console.log('Found holiday data:', holidayData); // Debug log
        
        return holidayData;
    }

    // Get available locations for debugging
    function getAvailableLocations() {
        const holidays = appData.holidays[currentPI] || [];
        return holidays.map(h => h.location).join(', ');
    }

    // Get iteration data
    function getIterationData() {
        return appData.iterations[currentPI];
    }

    // Calculate capacity hours for all iterations
    function calculateCapacityHours(formData, holidayData, iterationData) {
        console.log('Calculating capacity hours with:', {
            formData,
            holidayData,
            iterationData
        }); // Debug log
        
        const result = {
            it1Hours: calculateAvailableHours(iterationData.it1, holidayData.parseInt(it1), formData.it1Leave, formData.capacity),
            it2Hours: calculateAvailableHours(iterationData.it2, holidayData.parseInt(it2), formData.it2Leave, formData.capacity),
            it3Hours: calculateAvailableHours(iterationData.it3, holidayData.parseInt(it3), formData.it3Leave, formData.capacity),
            it4Hours: calculateAvailableHours(iterationData.it4, holidayData.parseInt(it4), formData.it4Leave, formData.capacity),
            it5Hours: calculateAvailableHours(iterationData.it5, holidayData.parseInt(it5), formData.it5Leave, formData.capacity),
            it6Hours: calculateAvailableHours(iterationData.it6, holidayData.parseInt(it6), formData.it6Leave, formData.capacity)
        };
        
        console.log('Calculated hours result:', result); // Debug log
        
        return result;
    }

    // Calculate available hours using the formula
    function calculateAvailableHours(iterationDays, holidayDays, leaveDays, capacity) {
        // Formula: (Iteration Days - Holiday Days - Leave Days) × (Capacity %) × 8 hours per day
        const workDays = Math.max(0, iterationDays - holidayDays - leaveDays);
        const hours = workDays * (capacity / 100) * 8;
        const result = Math.round(hours);
        
        console.log(`Calculation: (${iterationDays} - ${holidayDays} - ${leaveDays}) × ${capacity}% × 8 = ${result} hours`); // Debug log
        
        return result;
    }

    // Create leave entry object
    function createLeaveEntry(formData, capacityHours) {
        const totalHours = Object.values(capacityHours).reduce((sum, hours) => sum + hours, 0);
        
        return {
            id: selectedLeaveId || generateId(),
            pi: currentPI,
            resourceName: formData.resourceName,
            team: formData.team,
            location: formData.location,
            capacity: formData.capacity,
            it1Leave: formData.it1Leave,
            it2Leave: formData.it2Leave,
            it3Leave: formData.it3Leave,
            it4Leave: formData.it4Leave,
            it5Leave: formData.it5Leave,
            it6Leave: formData.it6Leave,
            it1Hours: capacityHours.it1Hours,
            it2Hours: capacityHours.it2Hours,
            it3Hours: capacityHours.it3Hours,
            it4Hours: capacityHours.it4Hours,
            it5Hours: capacityHours.it5Hours,
            it6Hours: capacityHours.it6Hours,
            totalHours: totalHours,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
    }

    // Create capacity entry object
    function createCapacityEntry(leaveEntry, capacityHours) {
        return {
            id: leaveEntry.id, // Same ID as leave entry for linking
            pi: leaveEntry.pi,
            resourceId: leaveEntry.id,
            it1AvailableHours: capacityHours.it1Hours,
            it2AvailableHours: capacityHours.it2Hours,
            it3AvailableHours: capacityHours.it3Hours,
            it4AvailableHours: capacityHours.it4Hours,
            it5AvailableHours: capacityHours.it5Hours,
            it6AvailableHours: capacityHours.it6Hours,
            totalAvailableHours: Object.values(capacityHours).reduce((sum, hours) => sum + hours, 0),
            calculatedAt: new Date().toISOString()
        };
    }

    // Update local data
    function updateLocalData(leaveEntry) {
        if (!appData.leaves[currentPI]) {
            appData.leaves[currentPI] = [];
        }
        
        if (selectedLeaveId) {
            const index = appData.leaves[currentPI].findIndex(l => l.id === selectedLeaveId);
            if (index !== -1) {
                appData.leaves[currentPI][index] = leaveEntry;
            }
        } else {
            appData.leaves[currentPI].push(leaveEntry);
        }
    }

    // Refresh UI after data changes
    async function refreshUI() {
        await fetchLeavesFromPowerAutomate();
        updateLeaveTable();
        populateFilterDropdowns();
        currentEnteredLeavesPage = 1;
        displayEnteredLeavesBelow();
    }

    // Reset form
    function resetForm() {
        const leaveForm = document.getElementById('leave-form');
        if (leaveForm) {
            leaveForm.reset();
        }
        
        const updateBtn = document.getElementById('update-leave-btn');
        if (updateBtn) {
            updateBtn.disabled = true;
        }
        selectedLeaveId = null;
        
        const formElement = document.getElementById('leave-form');
        if (formElement) {
            formElement.scrollIntoView({ behavior: 'smooth' });
        }
    }

    // Edit leave entry
    function editLeaveEntry(e) {
        const leaveId = e.currentTarget.getAttribute('data-id');
        const leave = findLeaveById(leaveId);

        if (leave) {
            populateFormWithLeaveData(leave);
            const updateBtn = document.getElementById('update-leave-btn');
            if (updateBtn) {
                updateBtn.disabled = false;
            }
            selectedLeaveId = leaveId;
            const formElement = document.getElementById('leave-form');
            if (formElement) {
                formElement.scrollIntoView({ behavior: 'smooth' });
            }
        }
    }

    // Populate form with leave data
    function populateFormWithLeaveData(leave) {
        const elements = {
            'resource-name': leave.resourceName,
            'resource-team': leave.team,
            'resource-location': leave.location,
            'capacity': leave.capacity,
            'it1-leave': leave.it1Leave,
            'it2-leave': leave.it2Leave,
            'it3-leave': leave.it3Leave,
            'it4-leave': leave.it4Leave,
            'it5-leave': leave.it5Leave,
            'it6-leave': leave.it6Leave
        };
        
        Object.keys(elements).forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.value = elements[id];
            }
        });
    }

    // Update leave entry
    function updateLeaveEntry() {
        const formElement = document.getElementById('leave-form');
        if (formElement) {
            formElement.dispatchEvent(new Event('submit'));
        }
    }

    // Delete leave entry
    async function deleteLeaveEntry(e) {
        const leaveId = e.currentTarget.getAttribute('data-id');
        
        if (confirm('Are you sure you want to delete this leave entry?')) {
            showLoading(true);
            
            try {
                const response = await deleteLeaveInPowerAutomate(leaveId);
                
                if (response && response.success) {
                    // Remove from local data
                    const leaveIndex = appData.leaves[currentPI].findIndex(l => l.id === leaveId);
                    if (leaveIndex !== -1) {
                        appData.leaves[currentPI].splice(leaveIndex, 1);
                    }
                    
                    // Update UI
                    await refreshUI();
                    
                    // Reset form if deleted leave was selected
                    if (selectedLeaveId === leaveId) {
                        resetForm();
                    }
                    
                    showSuccessMessage('Leave entry deleted successfully!');
                } else {
                    throw new Error('Failed to delete leave entry');
                }
                
            } catch (error) {
                console.error('Error deleting leave:', error);
                showErrorMessage('Error deleting leave entry. Please try again.');
            } finally {
                showLoading(false);
            }
        }
    }

    // Show/hide loading indicator
    function showLoading(show) {
        const loadingElement = document.getElementById('loading-indicator');
        if (loadingElement) {
            loadingElement.style.display = show ? 'block' : 'none';
        }
    }

    // Show success message
    function showSuccessMessage(message) {
        alert(message); // You can replace this with a better notification system
    }

    // Show error message
    function showErrorMessage(message) {
        alert(message); // You can replace this with a better notification system
    }

    // Find leave entry by ID
    function findLeaveById(id) {
        const leaves = appData.leaves[currentPI] || [];
        return leaves.find(leave => leave.id === id);
    }

    // Generate unique ID
    function generateId() {
        return 'leave_' + Date.now() + '_' + Math.floor(Math.random() * 1000);
    }

    // Create pagination containers
    function createPaginationContainer() {
        const tableContainer = document.querySelector('.resource-table-container');
        
        if (!tableContainer) {
            console.log('Table container not found, will create pagination container after table load');
            window.addEventListener('load', () => {
                setTimeout(createPaginationContainer, 500);
            });
            return;
        }
        
        let paginationContainer = document.getElementById('pagination-container');
        if (paginationContainer) {
            return;
        }
        
        paginationContainer = document.createElement('div');
        paginationContainer.id = 'pagination-container';
        paginationContainer.className = 'pagination-container';
        
        tableContainer.parentNode.insertBefore(paginationContainer, tableContainer.nextSibling);
        console.log('Pagination container created successfully');
    }

    function createEnteredLeavesPaginationContainer() {
        const enteredLeavesContainer = document.getElementById('entered-leaves-container');
        
        if (!enteredLeavesContainer) {
            console.log('Entered leaves container not found, will try again after page load');
            window.addEventListener('load', () => {
                setTimeout(createEnteredLeavesPaginationContainer, 500);
            });
            return;
        }
        
        let paginationContainer = document.getElementById('entered-leaves-pagination-container');
        if (paginationContainer) {
            return;
        }
        
        paginationContainer = document.createElement('div');
        paginationContainer.id = 'entered-leaves-pagination-container';
        paginationContainer.className = 'pagination-container';
        
        enteredLeavesContainer.appendChild(paginationContainer);
        console.log('Entered leaves pagination container created successfully');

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
                .loading-spinner {
                    display: none;
                    text-align: center;
                    padding: 20px;
                }
            `;
            document.head.appendChild(style);
        }
    }

    // Populate location and team filter dropdowns
    function populateFilterDropdowns() {
        const locationFilter = document.getElementById('location-filter');
        const teamFilter = document.getElementById('team-filter');
        
        if (!locationFilter || !teamFilter) {
            return;
        }
        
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
        const searchInput = document.getElementById('resource-search');
        const locationFilter = document.getElementById('location-filter');
        const teamFilter = document.getElementById('team-filter');
        const tableBody = document.getElementById('leave-table-body');
        
        if (!searchInput || !locationFilter || !teamFilter || !tableBody) {
            console.error('Required elements not found for filtering');
            return;
        }
        
        const searchTerm = searchInput.value.toLowerCase();
        const locationFilterValue = locationFilter.value;
        const teamFilterValue = teamFilter.value;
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
            const matchesLocation = locationFilterValue === 'all' ||
                leave.location === locationFilterValue;
            const matchesTeam = teamFilterValue === 'all' ||
                leave.team === teamFilterValue;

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

        // Calculate totals for all filtered records
        filteredLeaves.forEach(leave => {
            totalIt1 += leave.it1Hours;
            totalIt2 += leave.it2Hours;
            totalIt3 += leave.it3Hours;
            totalIt4 += leave.it4Hours;
            totalIt5 += leave.it5Hours;
            totalIt6 += leave.it6Hours;
            grandTotal += leave.totalHours;
        });

        // Update totals in footer (if elements exist)
        const totalElements = {
            'total-it1': totalIt1,
            'total-it2': totalIt2,
            'total-it3': totalIt3,
            'total-it4': totalIt4,
            'total-it5': totalIt5,
            'total-it6': totalIt6,
            'grand-total': grandTotal
        };

        Object.keys(totalElements).forEach(id => {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = totalElements[id];
            }
        });

        // Add event listeners to action buttons
        document.querySelectorAll('#leave-table-body .edit-btn').forEach(btn => {
            btn.addEventListener('click', editLeaveEntry);
        });

        document.querySelectorAll('#leave-table-body .delete-btn').forEach(btn => {
            btn.addEventListener('click', deleteLeaveEntry);
        });

        // Update "no results" message
        const noResultsMessage = document.getElementById('no-results-message');
        if (noResultsMessage) {
            if (filteredLeaves.length === 0) {
                noResultsMessage.style.display = 'block';
            } else {
                noResultsMessage.style.display = 'none';
            }
        }

        // Create pagination container if it doesn't exist yet and update controls
        createPaginationContainer();
        setTimeout(() => {
            updatePaginationControls(filteredLeaves.length, totalPages);
        }, 0);
    }

    // Update pagination controls for main table
    function updatePaginationControls(totalRecords, totalPages) {
        let paginationContainer = document.getElementById('pagination-container');
        if (!paginationContainer) {
            console.log('Pagination container not found. Creating new container.');
            createPaginationContainer();
            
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
        firstPageBtn.innerHTML = '&laquo;';
        firstPageBtn.className = 'pagination-btn';
        firstPageBtn.disabled = currentPage === 1;
        firstPageBtn.addEventListener('click', () => {
            currentPage = 1;
            filterLeaveTable();
        });
        paginationControls.appendChild(firstPageBtn);

        // Previous page button
        const prevPageBtn = document.createElement('button');
        prevPageBtn.innerHTML = '&lsaquo;';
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

        if (endPage - startPage + 1 < maxPageButtonsToShow) {
            startPage = Math.max(1, endPage - maxPageButtonsToShow + 1);
        }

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
        nextPageBtn.innerHTML = '&rsaquo;';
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
        lastPageBtn.innerHTML = '&raquo;';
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
        let paginationContainer = document.getElementById('entered-leaves-pagination-container');
        if (!paginationContainer) {
            console.log('Entered leaves pagination container not found. Creating new container.');
            createEnteredLeavesPaginationContainer();
            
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
        firstPageBtn.innerHTML = '&laquo;';
        firstPageBtn.className = 'pagination-btn';
        firstPageBtn.disabled = currentEnteredLeavesPage === 1;
        firstPageBtn.addEventListener('click', () => {
            currentEnteredLeavesPage = 1;
            displayEnteredLeavesBelow();
        });
        paginationControls.appendChild(firstPageBtn);

        // Previous page button
        const prevPageBtn = document.createElement('button');
        prevPageBtn.innerHTML = '&lsaquo;';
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

        if (endPage - startPage + 1 < maxPageButtonsToShow) {
            startPage = Math.max(1, endPage - maxPageButtonsToShow + 1);
        }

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
        nextPageBtn.innerHTML = '&rsaquo;';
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
        lastPageBtn.innerHTML = '&raquo;';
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
        
        if (!enteredLeavesContainer) {
            console.error('Entered leaves container not found');
            return;
        }
        
        const leaves = appData.leaves[currentPI] || [];

        // Store pagination container if it exists
        const paginationContainer = document.getElementById('entered-leaves-pagination-container');
        enteredLeavesContainer.innerHTML = '';
        
        // Add pagination container back if it existed
        if (paginationContainer) {
            enteredLeavesContainer.appendChild(paginationContainer);
        } else {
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
            const finalPaginationContainer = document.getElementById('entered-leaves-pagination-container');
            enteredLeavesContainer.insertBefore(table, finalPaginationContainer);
            
            // Update pagination controls
            setTimeout(() => {
                updateEnteredLeavesPaginationControls(leaves.length, totalPages);
            }, 0);
        } else {
            // Show message if no leaves are entered
            const noLeavesMsg = document.createElement('p');
            noLeavesMsg.textContent = 'No leaves have been entered yet.';
            noLeavesMsg.className = 'no-leaves-message';
            const finalPaginationContainer = document.getElementById('entered-leaves-pagination-container');
            enteredLeavesContainer.insertBefore(noLeavesMsg, finalPaginationContainer);
        }
    }

    // Update leave table with current data
    function updateLeaveTable() {
        // Reset filters
        const searchInput = document.getElementById('resource-search');
        const locationFilter = document.getElementById('location-filter');
        const teamFilter = document.getElementById('team-filter');
        
        if (searchInput) searchInput.value = '';
        if (locationFilter) locationFilter.value = 'all';
        if (teamFilter) teamFilter.value = 'all';

        // Apply filtered view (with empty filters)
        filterLeaveTable();
    }

    // Reset all filters
    function resetFilters() {
        const searchInput = document.getElementById('resource-search');
        const locationFilter = document.getElementById('location-filter');
        const teamFilter = document.getElementById('team-filter');
        
        if (searchInput) searchInput.value = '';
        if (locationFilter) locationFilter.value = 'all';
        if (teamFilter) teamFilter.value = 'all';
        
        filterLeaveTable();
    }

    // Additional utility functions for resource availability display
    async function fetchResourceAvailability() {
        try {
            // Fetch both leave entries and capacity data
            const [leavesResponse, capacityResponse] = await Promise.all([
                fetchLeavesFromPowerAutomate(),
                fetchCapacityFromPowerAutomate()
            ]);
            
            // Combine data for resource availability display
            return combineResourceData(leavesResponse, capacityResponse);
        } catch (error) {
            console.error('Error fetching resource availability:', error);
            throw error;
        }
    }

    async function fetchCapacityFromPowerAutomate() {
        try {
            const requestData = {
                pi: currentPI,
                action: "fetch_capacity"
            };
            
            const response = await callPowerAutomate(POWER_AUTOMATE_URLS.fetchCapacity, 'POST', requestData);
            
            if (response && response.capacities) {
                if (!appData.capacity) {
                    appData.capacity = {};
                }
                appData.capacity[currentPI] = response.capacities;
            }
            
            return response;
        } catch (error) {
            console.error('Error fetching capacity:', error);
            throw error;
        }
    }

    function combineResourceData(leavesData, capacityData) {
        const leaves = leavesData?.leaves || [];
        const capacities = capacityData?.capacities || [];
        
        // Create a map of capacities by resource ID for efficient lookup
        const capacityMap = new Map();
        capacities.forEach(capacity => {
            capacityMap.set(capacity.resourceId, capacity);
        });
        
        // Combine leave entry data with capacity data
        return leaves.map(leave => {
            const capacity = capacityMap.get(leave.id) || {};
            
            return {
                // Resource details from leave entry table
                resourceName: leave.resourceName,
                team: leave.team,
                location: leave.location,
                capacity: leave.capacity,
                
                // Capacity details from capacity table
                it1AvailableHours: capacity.it1AvailableHours || leave.it1Hours,
                it2AvailableHours: capacity.it2AvailableHours || leave.it2Hours,
                it3AvailableHours: capacity.it3AvailableHours || leave.it3Hours,
                it4AvailableHours: capacity.it4AvailableHours || leave.it4Hours,
                it5AvailableHours: capacity.it5AvailableHours || leave.it5Hours,
                it6AvailableHours: capacity.it6AvailableHours || leave.it6Hours,
                totalAvailableHours: capacity.totalAvailableHours || leave.totalHours,
                
                // Metadata
                id: leave.id,
                calculatedAt: capacity.calculatedAt || leave.updatedAt
            };
        });
    }

    // Function to display resource availability table
    function displayResourceAvailability(resourceData) {
        const container = document.getElementById('resource-availability-container');
        
        if (!container) {
            console.error('Resource availability container not found');
            return;
        }
        
        // Clear existing content
        container.innerHTML = '';
        
        if (resourceData.length === 0) {
            container.innerHTML = '<p>No resource availability data found.</p>';
            return;
        }
        
        // Create table
        const table = document.createElement('table');
        table.className = 'resource-availability-table';
        
        // Create header
        const headerRow = table.createTHead().insertRow();
        const headers = [
            'Resource', 'Team', 'Location', 'Capacity (%)',
            'IT1 Hours', 'IT2 Hours', 'IT3 Hours',
            'IT4 Hours', 'IT5 Hours', 'IT6 Hours', 'Total Hours'
        ];
        
        headers.forEach(headerText => {
            const th = document.createElement('th');
            th.textContent = headerText;
            headerRow.appendChild(th);
        });
        
        // Create body
        const tbody = table.createTBody();
        
        resourceData.forEach(resource => {
            const row = tbody.insertRow();
            row.insertCell().textContent = resource.resourceName;
            row.insertCell().textContent = resource.team;
            row.insertCell().textContent = resource.location;
            row.insertCell().textContent = `${resource.capacity}%`;
            row.insertCell().textContent = resource.it1AvailableHours;
            row.insertCell().textContent = resource.it2AvailableHours;
            row.insertCell().textContent = resource.it3AvailableHours;
            row.insertCell().textContent = resource.it4AvailableHours;
            row.insertCell().textContent = resource.it5AvailableHours;
            row.insertCell().textContent = resource.it6AvailableHours;
            row.insertCell().textContent = resource.totalAvailableHours;
        });
        
        container.appendChild(table);
    }

    // Debug function to manually test holiday fetching - ENHANCED
    function debugHolidayFetching() {
        console.log('=== 🔍 MANUAL HOLIDAY DEBUG TEST ===');
        console.log('Current PI:', currentPI);
        console.log('Holiday fetch URL:', POWER_AUTOMATE_URLS.fetchHolidays);
        console.log('Current app data:', appData);
        
        // Test the URL directly
        console.log('🚀 Testing Power Automate flow directly...');
        
        fetchHolidaysData().then((response) => {
            console.log('✅ Manual fetch completed');
            console.log('Response:', response);
            console.log('Final holidays data in appData:', appData.holidays);
            console.log('Current PI holidays:', appData.holidays[currentPI]);
            
            if (appData.holidays[currentPI] && appData.holidays[currentPI].length > 0) {
                console.log('🎉 SUCCESS: Holiday data found!');
                console.log('Available locations:', appData.holidays[currentPI].map(h => h.location));
            } else {
                console.log('❌ PROBLEM: No holiday data available');
                console.log('👉 Next steps:');
                console.log('1. Check your Power Automate flow');
                console.log('2. Verify holiday data exists in your database');
                console.log('3. Test the flow manually in Power Automate portal');
            }
        }).catch(error => {
            console.error('❌ Manual fetch failed:', error);
            console.log('👉 Check network tab in developer tools for more details');
        });
    }

    // Debug function to manually test iterations fetching
    function debugIterationsFetching() {
        console.log('=== 🔍 MANUAL ITERATIONS DEBUG TEST ===');
        console.log('Current PI:', currentPI);
        console.log('Iterations fetch URL:', POWER_AUTOMATE_URLS.fetchIterations);
        console.log('Current app data:', appData);
        
        // Test the URL directly
        console.log('🚀 Testing iterations Power Automate flow directly...');
        
        fetchIterationsData().then((response) => {
            console.log('✅ Manual iterations fetch completed');
            console.log('Response:', response);
            console.log('Final iterations data in appData:', appData.iterations);
            console.log('Current PI iterations:', appData.iterations[currentPI]);
            
            if (appData.iterations[currentPI]) {
                console.log('🎉 SUCCESS: Iterations data found!');
                console.log('Iteration breakdown:', appData.iterations[currentPI]);
            } else {
                console.log('❌ PROBLEM: No iterations data available');
                console.log('👉 Next steps:');
                console.log('1. Check your Power Automate iterations flow');
                console.log('2. Verify iterations data exists in your database for PI:', currentPI);
                console.log('3. Test the flow manually in Power Automate portal');
                console.log('4. Expected data format: { it1: 10, it2: 10, it3: 10, it4: 10, it5: 10, it6: 10 }');
            }
        }).catch(error => {
            console.error('❌ Manual iterations fetch failed:', error);
            console.log('👉 Check network tab in developer tools for more details');
        });
    }

    // Test iterations Power Automate connection
    function testIterationsPowerAutomateConnection() {
        console.log('=== 🔗 TESTING ITERATIONS POWER AUTOMATE CONNECTION ===');
        
        const testData = {
            pi: currentPI,
            action: "fetch_iterations",
            test: true
        };
        
        console.log('Sending test request to:', POWER_AUTOMATE_URLS.fetchIterations);
        console.log('Test data:', testData);
        
        fetch(POWER_AUTOMATE_URLS.fetchIterations, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify(testData)
        })
        .then(response => {
            console.log('Response status:', response.status);
            console.log('Response headers:', [...response.headers.entries()]);
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            return response.text(); // Get as text first to see raw response
        })
        .then(text => {
            console.log('Raw response text:', text);
            
            try {
                const json = JSON.parse(text);
                console.log('Parsed JSON:', json);
            } catch (e) {
                console.log('Response is not valid JSON:', e.message);
            }
        })
        .catch(error => {
            console.error('Iterations connection test failed:', error);
            
            if (error.message.includes('Failed to fetch')) {
                console.log('❌ NETWORK ERROR - Possible issues:');
                console.log('1. Power Automate iterations flow URL is wrong');
                console.log('2. Flow is not enabled/published');
                console.log('3. CORS policy blocking the request');
                console.log('4. Network firewall blocking the request');
            }
        });
    }

    // Combined debug function to test both holidays and iterations
    function debugAllDataFetching() {
        console.log('=== 🔍 COMPREHENSIVE DATA FETCHING DEBUG ===');
        console.log('Testing both holidays and iterations data fetching...');
        
        Promise.all([
            fetchHolidaysData().catch(err => ({ error: 'holidays', details: err })),
            fetchIterationsData().catch(err => ({ error: 'iterations', details: err }))
        ]).then(results => {
            console.log('=== RESULTS SUMMARY ===');
            console.log('Holidays result:', results[0]);
            console.log('Iterations result:', results[1]);
            
            console.log('Final app data state:');
            console.log('- Holidays:', appData.holidays[currentPI]);
            console.log('- Iterations:', appData.iterations[currentPI]);
            
            // Check what's working and what's not
            const holidaysWorking = appData.holidays[currentPI] && appData.holidays[currentPI].length > 0;
            const iterationsWorking = appData.iterations[currentPI] !== null && appData.iterations[currentPI] !== undefined;
            
            console.log('=== STATUS CHECK ===');
            console.log('✅ Holidays working:', holidaysWorking);
            console.log('✅ Iterations working:', iterationsWorking);
            
            if (holidaysWorking && iterationsWorking) {
                console.log('🎉 SUCCESS: Both data sources are working! You should be able to submit the form now.');
            } else {
                console.log('❌ Issues found:');
                if (!holidaysWorking) {
                    console.log('- Holidays data is missing or empty');
                }
                if (!iterationsWorking) {
                    console.log('- Iterations data is missing');
                }
            }
        });
    }

    // Export functions for external use - Only expose what's needed publicly
    window.LeaveManagement = {
        initializeLeavePanel: initializeLeavePanel,
        fetchResourceAvailability: fetchResourceAvailability,
        displayResourceAvailability: displayResourceAvailability,
        resetFilters: resetFilters,
        
        // Debug functions
        debugHolidayFetching: debugHolidayFetching,
        debugIterationsFetching: debugIterationsFetching, // New iterations debug
        debugAllDataFetching: debugAllDataFetching, // Combined debug
        testPowerAutomateConnection: testPowerAutomateConnection,
        testIterationsPowerAutomateConnection: testIterationsPowerAutomateConnection, // New iterations connection test
        
        // Utility functions
        getCurrentPI: function() { return currentPI; },
        setCurrentPI: function(pi) {
            currentPI = pi;
            initializeLeavePanel();
        },
        
        // Data access for debugging
        getAppData: function() { return appData; },
        
        // Manual data refresh functions
        refreshData: function() {
            return initializeLeavePanel();
        },
        refreshHolidays: function() {
            return fetchHolidaysData();
        },
        refreshIterations: function() {
            return fetchIterationsData();
        },
        
        // Configuration access
        getPowerAutomateUrls: function() {
            return POWER_AUTOMATE_URLS;
        }
    };

})(); // End of IIFE (Immediately Invoked Function Expression)