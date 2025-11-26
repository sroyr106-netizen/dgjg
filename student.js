// Student Portal Functionality
(function () {
    'use strict';

    // ===================================
    // State Management
    // ===================================

    let currentStudent = null;

    // ===================================
    // DOM Elements
    // ===================================

    const loginScreen = document.getElementById('loginScreen');
    const dashboard = document.getElementById('dashboard');
    const loginForm = document.getElementById('loginForm');
    const loginError = document.getElementById('loginError');
    const logoutBtn = document.getElementById('logoutBtn');

    // Header elements
    const studentNameElement = document.getElementById('studentName');
    const studentRollElement = document.getElementById('studentRoll');

    // Statistics elements
    const overallPercentage = document.getElementById('overallPercentage');
    const totalClasses = document.getElementById('totalClasses');
    const totalPresent = document.getElementById('totalPresent');
    const totalSubjects = document.getElementById('totalSubjects');
    const progressCircle = document.getElementById('progressCircle');

    // Content elements
    const subjectCards = document.getElementById('subjectCards');
    const attendanceTableBody = document.getElementById('attendanceTableBody');

    // ===================================
    // Authentication
    // ===================================

    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const rollNumber = document.getElementById('rollNumber').value.trim();
        const student = storage.getStudentByRollNumber(rollNumber);

        if (student) {
            currentStudent = student;
            loginScreen.style.display = 'none';
            dashboard.classList.add('active');
            loadDashboardData();
        } else {
            loginError.classList.add('show');
        }
    });

    logoutBtn.addEventListener('click', () => {
        currentStudent = null;
        loginScreen.style.display = 'flex';
        dashboard.classList.remove('active');
        loginForm.reset();
        loginError.classList.remove('show');
    });

    // ===================================
    // Load Dashboard Data
    // ===================================

    function loadDashboardData() {
        if (!currentStudent) return;

        // Update header
        studentNameElement.textContent = `Welcome, ${currentStudent.name}`;
        studentRollElement.textContent = currentStudent.rollNumber;

        // Get attendance records for this student
        const records = storage.getAttendanceByStudent(currentStudent.rollNumber);

        // Calculate statistics
        calculateStatistics(records);

        // Load subject-wise attendance
        loadSubjectWiseAttendance(records);

        // Load attendance history
        loadAttendanceHistory(records);
    }

    // ===================================
    // Calculate Statistics
    // ===================================

    function calculateStatistics(records) {
        const total = records.length;
        const present = records.filter(r => r.status === 'Present').length;
        const percentage = total > 0 ? Math.round((present / total) * 100) : 0;

        // Get unique subjects
        const subjects = [...new Set(records.map(r => r.subject))];

        // Update statistics
        overallPercentage.textContent = `${percentage}%`;
        totalClasses.textContent = total;
        totalPresent.textContent = present;
        totalSubjects.textContent = subjects.length;

        // Update progress circle
        updateProgressCircle(percentage);
    }

    function updateProgressCircle(percentage) {
        const circumference = 2 * Math.PI * 52; // r = 52
        const offset = circumference - (percentage / 100) * circumference;
        progressCircle.style.strokeDashoffset = offset;
    }

    // ===================================
    // Subject-wise Attendance
    // ===================================

    function loadSubjectWiseAttendance(records) {
        subjectCards.innerHTML = '';

        if (records.length === 0) {
            subjectCards.innerHTML = `
                <div class="empty-state" style="grid-column: 1 / -1;">
                    <p>No attendance records found</p>
                </div>
            `;
            return;
        }

        // Group records by subject
        const subjectData = {};

        records.forEach(record => {
            if (!subjectData[record.subject]) {
                subjectData[record.subject] = {
                    total: 0,
                    present: 0
                };
            }
            subjectData[record.subject].total++;
            if (record.status === 'Present') {
                subjectData[record.subject].present++;
            }
        });

        // Create cards for each subject
        Object.keys(subjectData).forEach(subject => {
            const data = subjectData[subject];
            const percentage = Math.round((data.present / data.total) * 100);

            const card = document.createElement('div');
            card.className = 'subject-card';
            card.innerHTML = `
                <h4>${subject}</h4>
                <div class="percentage">${percentage}%</div>
                <div class="label">${data.present} / ${data.total} classes</div>
            `;

            // Color code based on percentage
            if (percentage >= 75) {
                card.style.background = 'var(--gradient-success)';
            } else if (percentage >= 50) {
                card.style.background = 'var(--gradient-secondary)';
            } else {
                card.style.background = 'linear-gradient(135deg, #ef4444 0%, #f87171 100%)';
            }

            subjectCards.appendChild(card);
        });
    }

    // ===================================
    // Attendance History
    // ===================================

    function loadAttendanceHistory(records) {
        attendanceTableBody.innerHTML = '';

        if (records.length === 0) {
            attendanceTableBody.innerHTML = `
                <tr>
                    <td colspan="4" class="empty-state">
                        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="margin: 0 auto;">
                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                            <line x1="16" y1="2" x2="16" y2="6"></line>
                            <line x1="8" y1="2" x2="8" y2="6"></line>
                            <line x1="3" y1="10" x2="21" y2="10"></line>
                        </svg>
                        <p>No attendance records yet</p>
                    </td>
                </tr>
            `;
            return;
        }

        // Sort by timestamp (newest first)
        const sortedRecords = [...records].sort((a, b) =>
            new Date(b.timestamp) - new Date(a.timestamp)
        );

        sortedRecords.forEach(record => {
            const date = new Date(record.timestamp);
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${date.toLocaleDateString()}</td>
                <td>${date.toLocaleTimeString()}</td>
                <td>${record.subject}</td>
                <td>
                    <span class="status-badge status-${record.status.toLowerCase()}">
                        ${record.status}
                    </span>
                </td>
            `;
            attendanceTableBody.appendChild(row);
        });
    }
})();
