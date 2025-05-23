// Global variables
let currentPI = 1;
const maxPI = 10; // Maximum number of PIs allowed

// Data storage
const appData = {
    holidays: {},
    iterations: {},
    leaves: {}
};

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Load data from localStorage if available
    loadDataFromStorage();
    
    // Initialize event listeners
    initializeEventListeners();
    
    // Update UI based on current data
    updateUI();
    
    // Load required libraries
    loadRequiredLibraries();
});

// Load required external libraries
function loadRequiredLibraries() {
    // Load SheetJS (XLSX) for Excel export
    if (!window.XLSX) {
        const sheetJsScript = document.createElement('script');
        sheetJsScript.src = 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';
        document.head.appendChild(sheetJsScript);
    }
    
    // Load jsPDF for PDF export
    // if (!window.jsPDF) {
    //     const jsPdfScript = document.createElement('script');
    //     jsPdfScript.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
    //     document.head.appendChild(jsPdfScript);
    // }

    // Load jsPDF-AutoTable for table support in PDF
    // if (!window.jspdf?.autoTable) {
    //     const autoTableScript = document.createElement('script');
    //     autoTableScript.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.5.28/jspdf.plugin.autotable.min.js';
    //     document.head.appendChild(autoTableScript);
    // }
    if (!window.jspdf || !window.jspdf.autoTable) {
    const autoTableScript = document.createElement('script');
    autoTableScript.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.5.28/jspdf.plugin.autotable.min.js';
    autoTableScript.onload = () => {
        console.log('jsPDF AutoTable plugin loaded.');
        // You can now safely use autoTable
    };
    document.head.appendChild(autoTableScript);
}

}

// Initialize all event listeners
function initializeEventListeners() {
    // PI tabs click event
    document.querySelectorAll('.pi-tab').forEach(tab => {
        tab.addEventListener('click', switchPI);
    });
    
    // Add new PI tab button
    document.getElementById('add-pi-tab').addEventListener('click', addNewPITab);
    
    // Sub-tabs click event
    document.querySelectorAll('.sub-tab').forEach(tab => {
        tab.addEventListener('click', switchSubTab);
    });
    
    // Export modal close button
    document.querySelector('.close-btn').addEventListener('click', () => {
        document.getElementById('export-modal').style.display = 'none';
    });
    
    // Export buttons click events
    document.getElementById('export-holiday-btn').addEventListener('click', showExportModal);
    document.getElementById('export-iteration-btn').addEventListener('click', showExportModal);
    document.getElementById('export-leave-btn').addEventListener('click', showExportModal);
    
    // Export format buttons
    document.getElementById('export-csv').addEventListener('click', () => exportData('csv'));
    document.getElementById('export-excel').addEventListener('click', () => exportData('excel'));
    document.getElementById('export-pdf').addEventListener('click', () => exportData('pdf'));
    
    // Close modal when clicking outside
    window.addEventListener('click', (e) => {
        const modal = document.getElementById('export-modal');
        if (e.target === modal) {
            modal.style.display = 'none';
        }
    });
}

// Switch between PI tabs
function switchPI(e) {
    // Remove active class from all tabs
    document.querySelectorAll('.pi-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Add active class to clicked tab
    e.target.classList.add('active');
    
    // Update current PI
    currentPI = parseInt(e.target.getAttribute('data-pi'));
    
    // Update PI display in all panels
    document.getElementById('current-pi').textContent = currentPI;
    document.getElementById('current-pi-iteration').textContent = currentPI;
    document.getElementById('current-pi-leave').textContent = currentPI;
    
    // Refresh all data tables
    updateHolidayTable();
    updateIterationTable();
    updateLeaveTable();
    
    // // Update location dropdown in leave form
    // updateLocationDropdown();
}

// Add a new PI tab
function addNewPITab() {
    const piTabs = document.getElementById('pi-tabs');
    const tabsCount = piTabs.querySelectorAll('.pi-tab').length;
    
    if (tabsCount < maxPI) {
        const newPI = tabsCount + 1;
        const newTab = document.createElement('li');
        newTab.innerHTML = `<button class="pi-tab" data-pi="${newPI}">PI-${newPI}</button>`;
        
        // Add click event to the new tab
        newTab.querySelector('.pi-tab').addEventListener('click', switchPI);
        
        // Insert before the add button
        piTabs.insertBefore(newTab, document.getElementById('add-pi-tab').parentElement);
    } else {
        alert(`Maximum of ${maxPI} PIs allowed.`);
    }
}

// Switch between sub-tabs
function switchSubTab(e) {
    // Remove active class from all sub-tabs
    document.querySelectorAll('.sub-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Add active class to clicked sub-tab
    e.target.classList.add('active');
    
    // Hide all panels
    document.querySelectorAll('.panel').forEach(panel => {
        panel.classList.remove('active');
    });
    
    // Show corresponding panel
    const tabName = e.target.getAttribute('data-tab');
    document.getElementById(`${tabName}-panel`).classList.add('active');
}

// Show export modal
function showExportModal() {
    document.getElementById('export-modal').style.display = 'block';
}

// Export data based on selected format
function exportData(format) {
    const activePanel = document.querySelector('.panel.active').id;
    let data;
    let filename;
    
    // Determine which data to export based on active panel
    switch (activePanel) {
        case 'holiday-panel':
            data = appData.holidays[currentPI] || [];
            filename = `PI-${currentPI}_Holiday_List`;
            break;
        case 'iteration-panel':
            data = appData.iterations[currentPI] || {};
            filename = `PI-${currentPI}_Iteration_Days`;
            break;
        case 'leave-panel':
            data = appData.leaves[currentPI] || [];
            filename = `PI-${currentPI}_Resource_Availability`;
            break;
        default:
            data = {};
            filename = 'Export';
    }
    
    // Handle export based on format
    switch (format) {
        case 'csv':
            exportToCSV(data, filename, activePanel);
            break;
        case 'excel':
            exportToExcel(data, filename, activePanel);
            break;
        case 'pdf':
            // exportToPDF(data, filename, activePanel);
            loadJsPDFAndAutoTable(() => {
            exportToPDF(data, filename, activePanel); 
});

            break;
    }
    
    // Close the modal
    document.getElementById('export-modal').style.display = 'none';
}

// Export data to Excel
// function exportToExcel(data, filename, panelType) {
//     if (!data || (Array.isArray(data) && data.length === 0)) {
//         alert('No data to export');
//         return;
//     }

//     // Check if XLSX library is loaded
//     if (!window.XLSX) {
//         alert('Excel export library is still loading. Please try again in a moment.');
//         return;
//     }

//     // Prepare workbook and worksheet
//     const wb = XLSX.utils.book_new();
//     let ws;

//     // Handle different data structures based on panel type
//     if (panelType === 'holiday-panel') {
//         // For holidays, create a worksheet without the ID column
//         const cleanedData = data.map(item => {
//             const { id, pi, ...rest } = item;
//             return {
//                 Location: rest.location,
//                 'IT-1': rest.it1,
//                 'IT-2': rest.it2,
//                 'IT-3': rest.it3,
//                 'IT-4': rest.it4,
//                 'IT-5': rest.it5,
//                 'IT-6': rest.it6
//             };
//         });
//         ws = XLSX.utils.json_to_sheet(cleanedData);
//     } else if (panelType === 'iteration-panel') {
//         // For iterations, convert to array format
//         const iterationData = [{
//             'IT-1': data.it1 || 0,
//             'IT-2': data.it2 || 0,
//             'IT-3': data.it3 || 0,
//             'IT-4': data.it4 || 0,
//             'IT-5': data.it5 || 0,
//             'IT-6': data.it6 || 0
//         }];
//         ws = XLSX.utils.json_to_sheet(iterationData);
//     } else if (panelType === 'leave-panel') {
//         // For leaves, create a worksheet without the ID and PI column
//         const cleanedData = data.map(item => {
//             const { id, pi, ...rest } = item;
//             return {
//                 'Resource Name': rest.resourceName,
//                 'Team': rest.team,
//                 'Location': rest.location,
//                 'Capacity (%)': rest.capacity,
//                 'IT-1 Hours': rest.it1Hours || 0,
//                 'IT-2 Hours': rest.it2Hours || 0,
//                 'IT-3 Hours': rest.it3Hours || 0,
//                 'IT-4 Hours': rest.it4Hours || 0,
//                 'IT-5 Hours': rest.it5Hours || 0,
//                 'IT-6 Hours': rest.it6Hours || 0,
//                 'Total Hours': rest.totalHours || 0
//             };
//         });
//         ws = XLSX.utils.json_to_sheet(cleanedData);
//     } else {
//         // Fallback for unexpected panel type
//         ws = XLSX.utils.json_to_sheet(Array.isArray(data) ? data : [data]);
//     }

//     // Add worksheet to workbook
//     XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

//     // Generate Excel file
//     XLSX.writeFile(wb, `${filename}.xlsx`);
// }
// Export data to Excel with enhanced formatting and totals
function exportToExcel(data, filename, panelType) {
    if (!data || (Array.isArray(data) && data.length === 0)) {
        alert('No data to export');
        return;
    }

    // Check if XLSX library is loaded
    if (!window.XLSX) {
        alert('Excel export library is still loading. Please try again in a moment.');
        return;
    }

    // Prepare workbook and worksheet
    const wb = XLSX.utils.book_new();
    let ws;

    // Handle different data structures based on panel type
    if (panelType === 'holiday-panel') {
        // For holidays, create a worksheet without the ID column
        const cleanedData = data.map(item => {
            const { id, pi, ...rest } = item;
            return {
                Location: rest.location,
                'IT-1': rest.it1,
                'IT-2': rest.it2,
                'IT-3': rest.it3,
                'IT-4': rest.it4,
                'IT-5': rest.it5,
                'IT-6': rest.it6
            };
        });
        ws = XLSX.utils.json_to_sheet(cleanedData);
    } else if (panelType === 'iteration-panel') {
        // For iterations, convert to array format
        const iterationData = [{
            'IT-1': data.it1 || 0,
            'IT-2': data.it2 || 0,
            'IT-3': data.it3 || 0,
            'IT-4': data.it4 || 0,
            'IT-5': data.it5 || 0,
            'IT-6': data.it6 || 0
        }];
        ws = XLSX.utils.json_to_sheet(iterationData);
    } else if (panelType === 'leave-panel') {
        // For leaves, create enhanced worksheet with resource availability and leave data
        
        // First part: Resource availability (hours)
        const availabilityData = data.map(item => {
            const { id, pi, ...rest } = item;
            return {
                'Resource Name': rest.resourceName,
                'Team': rest.team,
                'Location': rest.location,
                'Capacity (%)': rest.capacity,
                'IT-1 Hours': rest.it1Hours || 0,
                'IT-2 Hours': rest.it2Hours || 0,
                'IT-3 Hours': rest.it3Hours || 0,
                'IT-4 Hours': rest.it4Hours || 0,
                'IT-5 Hours': rest.it5Hours || 0,
                'IT-6 Hours': rest.it6Hours || 0,
                'Total Hours': rest.totalHours || 0
            };
        });
        
        // Calculate totals for each column
        const totals = {
            'Resource Name': 'TOTAL',
            'Team': '',
            'Location': '',
            'Capacity (%)': '',
            'IT-1 Hours': 0,
            'IT-2 Hours': 0,
            'IT-3 Hours': 0,
            'IT-4 Hours': 0,
            'IT-5 Hours': 0,
            'IT-6 Hours': 0,
            'Total Hours': 0
        };
        
        // Sum up all columns
        availabilityData.forEach(item => {
            totals['IT-1 Hours'] += Number(item['IT-1 Hours']);
            totals['IT-2 Hours'] += Number(item['IT-2 Hours']);
            totals['IT-3 Hours'] += Number(item['IT-3 Hours']);
            totals['IT-4 Hours'] += Number(item['IT-4 Hours']);
            totals['IT-5 Hours'] += Number(item['IT-5 Hours']);
            totals['IT-6 Hours'] += Number(item['IT-6 Hours']);
            totals['Total Hours'] += Number(item['Total Hours']);
        });
        
        // Add totals row to availability data
        availabilityData.push(totals);
        
        // Create worksheet with availability data
        ws = XLSX.utils.json_to_sheet(availabilityData);
        
        // Add a blank row after totals
        const blankRow = {
            'Resource Name': '',
            'Team': '',
            'Location': '',
            'Capacity (%)': '',
            'IT-1 Hours': '',
            'IT-2 Hours': '',
            'IT-3 Hours': '',
            'IT-4 Hours': '',
            'IT-5 Hours': '',
            'IT-6 Hours': '',
            'Total Hours': ''
        };
        
        // Add leave entries section header
        const leaveHeader = {
            'Resource Name': 'LEAVE ENTRIES',
            'Team': '',
            'Location': '',
            'Capacity (%)': '',
            'IT-1 Hours': '',
            'IT-2 Hours': '',
            'IT-3 Hours': '',
            'IT-4 Hours': '',
            'IT-5 Hours': '',
            'IT-6 Hours': '',
            'Total Hours': ''
        };
        
        // Create leave entries data
        const leaveData = data.map(item => {
            return {
                'Resource Name': item.resourceName,
                'Team': item.team,
                'Location': item.location,
                'Capacity (%)': item.capacity,
                'IT-1 Leave': item.it1Leave || 0,
                'IT-2 Leave': item.it2Leave || 0,
                'IT-3 Leave': item.it3Leave || 0,
                'IT-4 Leave': item.it4Leave || 0,
                'IT-5 Leave': item.it5Leave || 0,
                'IT-6 Leave': item.it6Leave || 0
            };
        });
        
        // Calculate leave totals
        const leaveTotals = {
            'Resource Name': 'TOTAL',
            'Team': '',
            'Location': '',
            'Capacity (%)': '',
            'IT-1 Leave': 0,
            'IT-2 Leave': 0,
            'IT-3 Leave': 0,
            'IT-4 Leave': 0,
            'IT-5 Leave': 0,
            'IT-6 Leave': 0
        };
        
        // Sum up all leave columns
        leaveData.forEach(item => {
            leaveTotals['IT-1 Leave'] += Number(item['IT-1 Leave']);
            leaveTotals['IT-2 Leave'] += Number(item['IT-2 Leave']);
            leaveTotals['IT-3 Leave'] += Number(item['IT-3 Leave']);
            leaveTotals['IT-4 Leave'] += Number(item['IT-4 Leave']);
            leaveTotals['IT-5 Leave'] += Number(item['IT-5 Leave']);
            leaveTotals['IT-6 Leave'] += Number(item['IT-6 Leave']);
        });
        
        // Add leave totals row
        leaveData.push(leaveTotals);
        
        // Append leave data to worksheet at row position after availability data
        const leaveHeaders = Object.keys(leaveData[0]);
        const leaveValues = leaveData.map(item => Object.values(item));
        
        // Get worksheet range
        const range = XLSX.utils.decode_range(ws['!ref']);
        const lastRow = range.e.r + 1; // Add 1 for 0-indexing
        
        // Append blank row and leave header
        XLSX.utils.sheet_add_json(ws, [blankRow, leaveHeader], {
            skipHeader: true,
            origin: lastRow
        });
        
        // Append leave data with headers
        XLSX.utils.sheet_add_json(ws, [leaveHeaders, ...leaveValues], {
            skipHeader: true,
            origin: lastRow + 2 // Add 2 for blank row and header
        });
        
        // Set column widths for the worksheet
        const wscols = [
            {wch: 20}, // Resource Name
            {wch: 15}, // Team
            {wch: 15}, // Location
            {wch: 12}, // Capacity
            {wch: 12}, // IT-1
            {wch: 12}, // IT-2
            {wch: 12}, // IT-3
            {wch: 12}, // IT-4
            {wch: 12}, // IT-5
            {wch: 12}, // IT-6
            {wch: 15}  // Total
        ];
        ws['!cols'] = wscols;
    } else {
        // Fallback for unexpected panel type
        ws = XLSX.utils.json_to_sheet(Array.isArray(data) ? data : [data]);
    }

    // Add worksheet to workbook
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');

    // Generate Excel file
    XLSX.writeFile(wb, `${filename}.xlsx`);
}


// Export data to CSV
function exportToCSV(data, filename, panelType) {
    if (!data || (Array.isArray(data) && data.length === 0)) {
        alert('No data to export');
        return;
    }
    
    let csvContent = '';
    
    // Handle different data structures based on panel type
    if (panelType === 'holiday-panel') {
        // CSV headers for holiday data
        csvContent = 'Location,IT-1,IT-2,IT-3,IT-4,IT-5,IT-6\n';
        
        // Add rows
        data.forEach(item => {
            csvContent += `${item.location},${item.it1},${item.it2},${item.it3},${item.it4},${item.it5},${item.it6}\n`;
        });
    } else if (panelType === 'iteration-panel') {
        // CSV headers for iteration data
        csvContent = 'IT-1,IT-2,IT-3,IT-4,IT-5,IT-6\n';
        
        // Add single row
        const it = data;
        csvContent += `${it.it1 || 0},${it.it2 || 0},${it.it3 || 0},${it.it4 || 0},${it.it5 || 0},${it.it6 || 0}\n`;
    } else if (panelType === 'leave-panel') {
        // CSV headers for leave data
        csvContent = 'Resource Name,Team,Location,Capacity (%),IT-1 Hours,IT-2 Hours,IT-3 Hours,IT-4 Hours,IT-5 Hours,IT-6 Hours,Total Hours\n';
        
        // Add rows
        data.forEach(item => {
            csvContent += `"${item.resourceName}",${item.team || ''},${item.location},${item.capacity},${item.it1Hours || 0},${item.it2Hours || 0},${item.it3Hours || 0},${item.it4Hours || 0},${item.it5Hours || 0},${item.it6Hours || 0},${item.totalHours || 0}\n`;
        });
    } else {
        // Generic CSV export fallback
        if (Array.isArray(data) && data.length > 0) {
            // Get headers from first object
            const headers = Object.keys(data[0]);
            csvContent += headers.join(',') + '\n';
            
            // Add data rows
            data.forEach(item => {
                const row = headers.map(header => {
                    let cell = item[header] || '';
                    // Escape quotes and wrap in quotes if contains comma
                    if (typeof cell === 'string' && (cell.includes(',') || cell.includes('"'))) {
                        cell = `"${cell.replace(/"/g, '""')}"`;
                    }
                    return cell;
                }).join(',');
                csvContent += row + '\n';
            });
        } else if (typeof data === 'object') {
            // For non-array objects
            const headers = Object.keys(data);
            csvContent += headers.join(',') + '\n';
            csvContent += headers.map(h => data[h]).join(',') + '\n';
        }
    }
    
    // Create download link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// Export data to PDF
// function exportToPDF(data, filename, panelType) {
//     if (!data || (Array.isArray(data) && data.length === 0)) {
//         alert('No data to export');
//         return;
//     }

//     // Check if jsPDF library is loaded
//     if (!window.jspdf || !window.jspdf.jsPDF) {
//         alert('PDF export library is still loading. Please try again in a moment.');
//         return;
//     }

//     // Create PDF document
//     const { jsPDF } = window.jspdf;
//     const doc = new jsPDF({
//         orientation: 'landscape',
//         unit: 'mm',
//         format: 'a4'
//     });

//     // Add title
//     doc.setFontSize(16);
//     doc.text(`${filename}`, 14, 15);
//     doc.setFontSize(12);
//     doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 22);

//     // Prepare table data
//     let columns = [];
//     let rows = [];

//     if (panelType === 'holiday-panel') {
//         columns = [
//             { header: 'Location', dataKey: 'location' },
//             { header: 'IT-1', dataKey: 'it1' },
//             { header: 'IT-2', dataKey: 'it2' },
//             { header: 'IT-3', dataKey: 'it3' },
//             { header: 'IT-4', dataKey: 'it4' },
//             { header: 'IT-5', dataKey: 'it5' },
//             { header: 'IT-6', dataKey: 'it6' }
//         ];
        
//         rows = data.map(item => {
//             const { id, pi, ...rest } = item;
//             return rest;
//         });
//     } else if (panelType === 'iteration-panel') {
//         columns = [
//             { header: 'IT-1', dataKey: 'it1' },
//             { header: 'IT-2', dataKey: 'it2' },
//             { header: 'IT-3', dataKey: 'it3' },
//             { header: 'IT-4', dataKey: 'it4' },
//             { header: 'IT-5', dataKey: 'it5' },
//             { header: 'IT-6', dataKey: 'it6' }
//         ];
        
//         rows = [{
//             it1: data.it1 || 0,
//             it2: data.it2 || 0,
//             it3: data.it3 || 0,
//             it4: data.it4 || 0,
//             it5: data.it5 || 0,
//             it6: data.it6 || 0
//         }];
//     } else if (panelType === 'leave-panel') {
//         columns = [
//             { header: 'Resource Name', dataKey: 'resourceName' },
//             { header: 'Team', dataKey: 'team' },
//             { header: 'Location', dataKey: 'location' },
//             { header: 'Capacity (%)', dataKey: 'capacity' },
//             { header: 'IT-1 Hours', dataKey: 'it1Hours' },
//             { header: 'IT-2 Hours', dataKey: 'it2Hours' },
//             { header: 'IT-3 Hours', dataKey: 'it3Hours' },
//             { header: 'IT-4 Hours', dataKey: 'it4Hours' },
//             { header: 'IT-5 Hours', dataKey: 'it5Hours' },
//             { header: 'IT-6 Hours', dataKey: 'it6Hours' },
//             { header: 'Total Hours', dataKey: 'totalHours' }
//         ];
        
//         rows = data.map(item => {
//             const { id, pi, ...rest } = item;
//             // Ensure all numeric fields have a value
//             return {
//                 ...rest,
//                 capacity: rest.capacity || 0,
//                 it1Hours: rest.it1Hours || 0,
//                 it2Hours: rest.it2Hours || 0,
//                 it3Hours: rest.it3Hours || 0,
//                 it4Hours: rest.it4Hours || 0,
//                 it5Hours: rest.it5Hours || 0,
//                 it6Hours: rest.it6Hours || 0,
//                 totalHours: rest.totalHours || 0
//             };
//         });
//     }

//     // Generate table
//     doc.autoTable({
//         head: [columns.map(col => col.header)],
//         body: rows.map(row => columns.map(col => row[col.dataKey])),
//         startY: 30,
//         headStyles: { fillColor: [41, 128, 185], textColor: 255 },
//         alternateRowStyles: { fillColor: [240, 240, 240] },
//         margin: { top: 30 }
//     });

//     // Save PDF
//     doc.save(`${filename}.pdf`);
// }
function exportToPDF(data, filename, panelType) {
    if (!data || (Array.isArray(data) && data.length === 0)) {
        alert('No data to export');
        return;
    }

    // Check if jsPDF library is loaded
    if (!window.jspdf || !window.jspdf.jsPDF) {
        alert('PDF export library is still loading. Please try again in a moment.');
        return;
    }

    // Create a new PDF document
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    // Set document title and metadata
    doc.setProperties({
        title: filename,
        creator: 'Resource Planner Application',
        subject: `PI-${currentPI} data export`
    });

    // Add title to the PDF
    doc.setFontSize(16);
    doc.text(filename, 14, 15);
    doc.setFontSize(10);

    // Handle different data structures based on panel type
    if (panelType === 'holiday-panel') {
        // For holidays, create a table without the ID column
        const headers = [['Location', 'IT-1', 'IT-2', 'IT-3', 'IT-4', 'IT-5', 'IT-6']];
        const body = data.map(item => [
            item.location,
            item.it1,
            item.it2,
            item.it3,
            item.it4,
            item.it5,
            item.it6
        ]);

        // Generate table
        doc.autoTable({
            head: headers,
            body: body,
            startY: 25,
            theme: 'grid',
            styles: { fontSize: 9 },
            headStyles: { fillColor: [66, 139, 202], textColor: 255 }
        });
    } else if (panelType === 'iteration-panel') {
        // For iterations, create a simple table
        const headers = [['IT-1', 'IT-2', 'IT-3', 'IT-4', 'IT-5', 'IT-6']];
        const body = [[
            data.it1 || 0,
            data.it2 || 0,
            data.it3 || 0,
            data.it4 || 0,
            data.it5 || 0,
            data.it6 || 0
        ]];

        // Generate table
        doc.autoTable({
            head: headers,
            body: body,
            startY: 25,
            theme: 'grid',
            styles: { fontSize: 9 },
            headStyles: { fillColor: [66, 139, 202], textColor: 255 }
        });
    } else if (panelType === 'leave-panel') {
        // For leaves, create enhanced tables with resource availability and leave data
        
        // First table: Resource availability (hours)
        const availabilityHeaders = [
            ['Resource Name', 'Team', 'Location', 'Capacity (%)', 'IT-1 Hours', 'IT-2 Hours', 'IT-3 Hours', 'IT-4 Hours', 'IT-5 Hours', 'IT-6 Hours', 'Total Hours']
        ];
        
        const availabilityBody = data.map(item => [
            item.resourceName,
            item.team || '',
            item.location,
            item.capacity,
            item.it1Hours || 0,
            item.it2Hours || 0,
            item.it3Hours || 0,
            item.it4Hours || 0,
            item.it5Hours || 0,
            item.it6Hours || 0,
            item.totalHours || 0
        ]);
        
        // Calculate totals for each column
        const totals = ['TOTAL', '', '', ''];
        let totalIt1 = 0, totalIt2 = 0, totalIt3 = 0, totalIt4 = 0, totalIt5 = 0, totalIt6 = 0, grandTotal = 0;
        
        data.forEach(item => {
            totalIt1 += Number(item.it1Hours || 0);
            totalIt2 += Number(item.it2Hours || 0);
            totalIt3 += Number(item.it3Hours || 0);
            totalIt4 += Number(item.it4Hours || 0);
            totalIt5 += Number(item.it5Hours || 0);
            totalIt6 += Number(item.it6Hours || 0);
            grandTotal += Number(item.totalHours || 0);
        });
        
        totals.push(totalIt1, totalIt2, totalIt3, totalIt4, totalIt5, totalIt6, grandTotal);
        availabilityBody.push(totals);
        
        // Generate the first table
        doc.autoTable({
            head: availabilityHeaders,
            body: availabilityBody,
            startY: 25,
            theme: 'grid',
            styles: { fontSize: 8 },
            headStyles: { fillColor: [66, 139, 202], textColor: 255 },
            footStyles: { fillColor: [211, 211, 211], fontStyle: 'bold' }
        });
        
        // Add leave entries title
        const finalY = doc.lastAutoTable.finalY || 130;
        doc.setFontSize(12);
        doc.text('LEAVE ENTRIES', 14, finalY + 15);
        
        // Second table: Leave entries
        const leaveHeaders = [
            ['Resource Name', 'Team', 'Location', 'Capacity (%)', 'IT-1 Leave', 'IT-2 Leave', 'IT-3 Leave', 'IT-4 Leave', 'IT-5 Leave', 'IT-6 Leave']
        ];
        
        const leaveBody = data.map(item => [
            item.resourceName,
            item.team || '',
            item.location,
            item.capacity,
            item.it1Leave || 0,
            item.it2Leave || 0,
            item.it3Leave || 0,
            item.it4Leave || 0,
            item.it5Leave || 0,
            item.it6Leave || 0
        ]);
        
        // Calculate leave totals
        const leaveTotals = ['TOTAL', '', '', ''];
        let totalLeaveIt1 = 0, totalLeaveIt2 = 0, totalLeaveIt3 = 0, totalLeaveIt4 = 0, totalLeaveIt5 = 0, totalLeaveIt6 = 0;
        
        data.forEach(item => {
            totalLeaveIt1 += Number(item.it1Leave || 0);
            totalLeaveIt2 += Number(item.it2Leave || 0);
            totalLeaveIt3 += Number(item.it3Leave || 0);
            totalLeaveIt4 += Number(item.it4Leave || 0);
            totalLeaveIt5 += Number(item.it5Leave || 0);
            totalLeaveIt6 += Number(item.it6Leave || 0);
        });
        
        leaveTotals.push(totalLeaveIt1, totalLeaveIt2, totalLeaveIt3, totalLeaveIt4, totalLeaveIt5, totalLeaveIt6);
        leaveBody.push(leaveTotals);
        
        // Generate the second table
        doc.autoTable({
            head: leaveHeaders,
            body: leaveBody,
            startY: finalY + 20,
            theme: 'grid',
            styles: { fontSize: 8 },
            headStyles: { fillColor: [66, 139, 202], textColor: 255 },
            footStyles: { fillColor: [211, 211, 211], fontStyle: 'bold' }
        });
    } else {
        // Generic table export fallback
        if (Array.isArray(data) && data.length > 0) {
            // Get headers from first object
            const headers = [Object.keys(data[0])];
            const body = data.map(item => Object.values(item));
            
            // Generate table
            doc.autoTable({
                head: headers,
                body: body,
                startY: 25,
                theme: 'grid',
                styles: { fontSize: 8 },
                headStyles: { fillColor: [66, 139, 202], textColor: 255 }
            });
        } else if (typeof data === 'object') {
            // For non-array objects
            const headers = [Object.keys(data)];
            const body = [Object.values(data)];
            
            // Generate table
            doc.autoTable({
                head: headers,
                body: body,
                startY: 25,
                theme: 'grid',
                styles: { fontSize: 8 },
                headStyles: { fillColor: [66, 139, 202], textColor: 255 }
            });
        }
    }
    
    // Add page number at the bottom
    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.text(`Page ${i} of ${pageCount}`, doc.internal.pageSize.width - 30, doc.internal.pageSize.height - 10);
    }
    
    // Save the PDF
    doc.save(`${filename}.pdf`);
}


// Update the UI with current data
function updateUI() {
    // Update all tables
    updateHolidayTable();
    updateIterationTable();
    updateLeaveTable();
    
    // // Update location dropdown
    // updateLocationDropdown();
}

// Save data to localStorage
function saveDataToStorage() {
    localStorage.setItem('appData', JSON.stringify(appData));
}

// Load data from localStorage
function loadDataFromStorage() {
    const savedData = localStorage.getItem('appData');
    if (savedData) {
        Object.assign(appData, JSON.parse(savedData));
    }
}

// Generate a unique ID
function generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

function loadJsPDFAndAutoTable(callback) {
    const loadScript = (src, onLoad) => {
        const script = document.createElement('script');
        script.src = src;
        script.onload = onLoad;
        document.head.appendChild(script);
    };

    if (!window.jspdf) {
        loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js', () => {
            window.jspdf = window.jspdf || window.jspdf.jsPDF ? window.jspdf : window.jspdf;
            loadAutoTable(callback);
        });
    } else if (!window.jspdf.autoTable) {
        loadAutoTable(callback);
    } else {
        callback(); // Already loaded
    }

    function loadAutoTable(cb) {
        loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.5.28/jspdf.plugin.autotable.min.js', cb);
    }
}

