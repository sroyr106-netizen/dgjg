// Admin Portal Functionality
(function () {
    'use strict';

    // ===================================
    // State Management
    // ===================================

    let isLoggedIn = false;
    let currentFaceDescriptor = null;
    let isScanning = false;
    let scanningSubject = null;

    // ===================================
    // DOM Elements
    // ===================================

    const loginScreen = document.getElementById('loginScreen');
    const dashboard = document.getElementById('dashboard');
    const loginForm = document.getElementById('loginForm');
    const loginError = document.getElementById('loginError');
    const logoutBtn = document.getElementById('logoutBtn');

    // Registration elements
    const registerVideoContainer = document.getElementById('registerVideoContainer');
    const startRegisterCamera = document.getElementById('startRegisterCamera');
    const captureFaceBtn = document.getElementById('captureFaceBtn');
    const capturedFaceImage = document.getElementById('capturedFaceImage');
    const registerForm = document.getElementById('registerForm');

    // Student management
    const searchStudent = document.getElementById('searchStudent');
    const studentsTableBody = document.getElementById('studentsTableBody');

    // Subject management
    const addSubjectForm = document.getElementById('addSubjectForm');
    const subjectList = document.getElementById('subjectList');
    const scanSubject = document.getElementById('scanSubject');
    const filterSubject = document.getElementById('filterSubject');

    // Scanning elements
    const scanVideoContainer = document.getElementById('scanVideoContainer');
    const startScanCamera = document.getElementById('startScanCamera');
    const stopScanCamera = document.getElementById('stopScanCamera');
    const scanResult = document.getElementById('scanResult');

    // Attendance records
    const attendanceTableBody = document.getElementById('attendanceTableBody');
    const filterDate = document.getElementById('filterDate');
    const filterStudent = document.getElementById('filterStudent');
    const copyRecordsBtn = document.getElementById('copyRecordsBtn');
    const downloadExcelBtn = document.getElementById('downloadExcelBtn');
    const downloadPdfBtn = document.getElementById('downloadPdfBtn');

    // ===================================
    // Authentication
    // ===================================

    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;

        if (storage.verifyAdmin(username, password)) {
            isLoggedIn = true;
            loginScreen.style.display = 'none';
            dashboard.classList.add('active');
            loadDashboardData();
        } else {
            loginError.classList.add('show');
        }
    });

    logoutBtn.addEventListener('click', () => {
        isLoggedIn = false;
        loginScreen.style.display = 'flex';
        dashboard.classList.remove('active');
        loginForm.reset();
        loginError.classList.remove('show');
    });

    // ===================================
    // Student Registration
    // ===================================

    let registerVideo = null;
    let registerCanvas = null;

    startRegisterCamera.addEventListener('click', async () => {
        try {
            // Create video element if not exists
            if (!registerVideo) {
                registerVideo = document.createElement('video');
                registerVideo.className = 'video-feed';
                registerVideo.autoplay = true;
                registerVideo.playsInline = true;

                registerCanvas = document.createElement('canvas');
                registerCanvas.className = 'video-overlay';

                registerVideoContainer.innerHTML = '';
                registerVideoContainer.appendChild(registerVideo);
                registerVideoContainer.appendChild(registerCanvas);
            }

            await faceDetection.loadModels();
            await faceDetection.startCamera(registerVideo);

            startRegisterCamera.classList.add('hidden');
            captureFaceBtn.classList.remove('hidden');

            // Start face detection overlay
            faceDetection.startDetectionLoop(registerVideo, registerCanvas, null, 100);
        } catch (error) {
            alert('Error accessing camera: ' + error.message);
        }
    });

    captureFaceBtn.addEventListener('click', async () => {
        try {
            const descriptor = await faceDetection.extractFaceDescriptor(registerVideo);

            if (descriptor) {
                currentFaceDescriptor = descriptor;

                // Capture image for preview
                const imageData = faceDetection.captureImage(registerVideo);
                capturedFaceImage.src = imageData;
                capturedFaceImage.classList.add('show');

                // Stop camera
                faceDetection.stopDetectionLoop();
                faceDetection.stopCamera();

                captureFaceBtn.classList.add('hidden');
                startRegisterCamera.classList.remove('hidden');

                alert('Face captured successfully! Fill in the student details and click Register.');
            } else {
                alert('No face detected. Please ensure your face is clearly visible and try again.');
            }
        } catch (error) {
            alert('Error capturing face: ' + error.message);
        }
    });

    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        if (!currentFaceDescriptor) {
            alert('Please capture the student\'s face first!');
            return;
        }

        const name = document.getElementById('studentName').value.trim();
        const collegeId = document.getElementById('collegeId').value.trim();
        const rollNumber = document.getElementById('rollNumber').value.trim();

        // Check if roll number already exists
        const existingStudent = storage.getStudentByRollNumber(rollNumber);
        if (existingStudent) {
            alert('A student with this roll number already exists!');
            return;
        }

        try {
            // Save student data
            const student = {
                name,
                collegeId,
                rollNumber,
                registeredDate: new Date().toISOString()
            };

            storage.addStudent(student);

            // Save face descriptor
            await storage.saveFaceDescriptor(rollNumber, currentFaceDescriptor);

            alert('Student registered successfully!');

            // Reset form
            registerForm.reset();
            capturedFaceImage.classList.remove('show');
            currentFaceDescriptor = null;

            // Reload students table
            loadStudentsTable();
        } catch (error) {
            alert('Error registering student: ' + error.message);
        }
    });

    // ===================================
    // Student Management
    // ===================================

    function loadStudentsTable(searchQuery = '') {
        const students = storage.getStudents();
        studentsTableBody.innerHTML = '';

        const filteredStudents = students.filter(student => {
            if (!searchQuery) return true;
            const query = searchQuery.toLowerCase();
            return student.name.toLowerCase().includes(query) ||
                student.collegeId.toLowerCase().includes(query) ||
                student.rollNumber.toLowerCase().includes(query);
        });

        if (filteredStudents.length === 0) {
            studentsTableBody.innerHTML = `
                <tr>
                    <td colspan="4" class="empty-state">
                        <p>${searchQuery ? 'No students found matching your search' : 'No students registered yet'}</p>
                    </td>
                </tr>
            `;
            return;
        }

        filteredStudents.forEach(student => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${student.name}</td>
                <td>${student.collegeId}</td>
                <td>${student.rollNumber}</td>
                <td class="action-buttons">
                    <button class="btn-small btn-delete" onclick="deleteStudentHandler('${student.rollNumber}')">Delete</button>
                </td>
            `;
            studentsTableBody.appendChild(row);
        });
    }

    searchStudent.addEventListener('input', (e) => {
        loadStudentsTable(e.target.value);
    });

    window.deleteStudentHandler = function (rollNumber) {
        if (confirm('Are you sure you want to delete this student? This will also delete all their attendance records.')) {
            storage.deleteStudent(rollNumber);
            storage.deleteAttendanceByStudent(rollNumber);
            loadStudentsTable();
            loadAttendanceRecords();
        }
    };

    // ===================================
    // Subject Management
    // ===================================

    function loadSubjects() {
        const subjects = storage.getSubjects();

        // Update subject list display
        subjectList.innerHTML = '';

        if (subjects.length === 0) {
            subjectList.innerHTML = '<p class="empty-state" style="width: 100%;">No subjects added yet</p>';
        } else {
            subjects.forEach(subject => {
                const tag = document.createElement('div');
                tag.className = 'subject-tag';
                tag.innerHTML = `
                    <span>${subject}</span>
                    <button onclick="deleteSubjectHandler('${subject}')">×</button>
                `;
                subjectList.appendChild(tag);
            });
        }

        // Update dropdowns
        updateSubjectDropdowns(subjects);
    }

    function updateSubjectDropdowns(subjects) {
        // Scan subject dropdown
        const currentScanValue = scanSubject.value;
        scanSubject.innerHTML = '<option value="">-- Select a subject --</option>';
        subjects.forEach(subject => {
            const option = document.createElement('option');
            option.value = subject;
            option.textContent = subject;
            scanSubject.appendChild(option);
        });
        if (currentScanValue && subjects.includes(currentScanValue)) {
            scanSubject.value = currentScanValue;
        }

        // Filter subject dropdown
        const currentFilterValue = filterSubject.value;
        filterSubject.innerHTML = '<option value="">All Subjects</option>';
        subjects.forEach(subject => {
            const option = document.createElement('option');
            option.value = subject;
            option.textContent = subject;
            filterSubject.appendChild(option);
        });
        if (currentFilterValue && subjects.includes(currentFilterValue)) {
            filterSubject.value = currentFilterValue;
        }
    }

    addSubjectForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const subjectName = document.getElementById('subjectName').value.trim();

        if (subjectName) {
            const added = storage.addSubject(subjectName);
            if (added) {
                document.getElementById('subjectName').value = '';
                loadSubjects();
            } else {
                alert('This subject already exists!');
            }
        }
    });

    window.deleteSubjectHandler = function (subject) {
        if (confirm(`Are you sure you want to delete "${subject}"?`)) {
            storage.deleteSubject(subject);
            loadSubjects();
        }
    };

    // ===================================
    // Attendance Scanning
    // ===================================

    let scanVideo = null;
    let scanCanvas = null;
    let detectionStatusDiv = null;

    startScanCamera.addEventListener('click', async () => {
        const selectedSubject = scanSubject.value;

        if (!selectedSubject) {
            alert('Please select a subject first!');
            return;
        }

        try {
            // Create video element if not exists
            if (!scanVideo) {
                scanVideo = document.createElement('video');
                scanVideo.className = 'video-feed';
                scanVideo.autoplay = true;
                scanVideo.playsInline = true;

                scanCanvas = document.createElement('canvas');
                scanCanvas.className = 'video-overlay';

                detectionStatusDiv = document.createElement('div');
                detectionStatusDiv.className = 'detection-status';
                detectionStatusDiv.textContent = 'Looking for faces...';

                scanVideoContainer.innerHTML = '';
                scanVideoContainer.appendChild(scanVideo);
                scanVideoContainer.appendChild(scanCanvas);
                scanVideoContainer.appendChild(detectionStatusDiv);
            }

            await faceDetection.loadModels();
            await faceDetection.startCamera(scanVideo);

            scanningSubject = selectedSubject;
            isScanning = true;

            startScanCamera.classList.add('hidden');
            stopScanCamera.classList.remove('hidden');
            scanSubject.disabled = true;

            // Start continuous face detection and recognition
            startFaceRecognitionLoop();
        } catch (error) {
            alert('Error accessing camera: ' + error.message);
        }
    });

    stopScanCamera.addEventListener('click', () => {
        stopScanning();
    });

    function stopScanning() {
        isScanning = false;
        faceDetection.stopDetectionLoop();
        faceDetection.stopCamera();

        startScanCamera.classList.remove('hidden');
        stopScanCamera.classList.add('hidden');
        scanSubject.disabled = false;

        if (scanVideoContainer) {
            scanVideoContainer.innerHTML = '<div class="camera-placeholder"><p>Select a subject and click "Start Scanning"</p></div>';
        }
    }

    async function startFaceRecognitionLoop() {
        if (!isScanning) return;

        try {
            const detection = await faceDetection.detectFace(scanVideo);

            if (detection) {
                faceDetection.drawDetection(scanCanvas, scanVideo, detection);
                detectionStatusDiv.textContent = 'Face detected - Verifying...';
                detectionStatusDiv.className = 'detection-status';

                // Get all stored face descriptors
                const storedDescriptors = await storage.getAllFaceDescriptors();

                // Find best match
                const match = await faceDetection.findBestMatch(detection.descriptor, storedDescriptors, 0.6);

                if (match) {
                    const student = storage.getStudentByRollNumber(match.rollNumber);

                    if (student) {
                        // Check if already marked today for this subject
                        const today = new Date().toDateString();
                        const existingRecords = storage.getAttendanceRecords();
                        const alreadyMarked = existingRecords.some(record => {
                            const recordDate = new Date(record.timestamp).toDateString();
                            return record.rollNumber === student.rollNumber &&
                                record.subject === scanningSubject &&
                                recordDate === today;
                        });

                        if (!alreadyMarked) {
                            // Mark attendance
                            const record = {
                                studentName: student.name,
                                rollNumber: student.rollNumber,
                                collegeId: student.collegeId,
                                subject: scanningSubject,
                                timestamp: new Date().toISOString(),
                                status: 'Present'
                            };

                            storage.addAttendanceRecord(record);

                            detectionStatusDiv.textContent = `✓ ${student.name} - Attendance Marked (${match.confidence}% match)`;
                            detectionStatusDiv.className = 'detection-status detected';

                            // Show success message
                            scanResult.innerHTML = `
                                <h3 style="color: var(--accent-success); margin-bottom: 0.5rem;">✓ Attendance Marked Successfully</h3>
                                <p><strong>${student.name}</strong> (${student.rollNumber})</p>
                                <p>Subject: ${scanningSubject}</p>
                                <p>Confidence: ${match.confidence}%</p>
                            `;
                            scanResult.classList.remove('hidden');

                            // Reload attendance table
                            loadAttendanceRecords();

                            // Clear success message after 5 seconds
                            setTimeout(() => {
                                scanResult.classList.add('hidden');
                            }, 5000);
                        } else {
                            detectionStatusDiv.textContent = `${student.name} - Already marked today for ${scanningSubject}`;
                            detectionStatusDiv.className = 'detection-status';
                        }
                    }
                } else {
                    detectionStatusDiv.textContent = 'Face detected but not recognized';
                    detectionStatusDiv.className = 'detection-status';
                }
            } else {
                faceDetection.clearCanvas(scanCanvas);
                detectionStatusDiv.textContent = 'Looking for faces...';
                detectionStatusDiv.className = 'detection-status';
            }
        } catch (error) {
            console.error('Recognition error:', error);
        }

        // Continue loop
        if (isScanning) {
            setTimeout(startFaceRecognitionLoop, 1000);
        }
    }

    // ===================================
    // Attendance Records
    // ===================================

    function loadAttendanceRecords() {
        const records = storage.getAttendanceRecords();
        const subjectFilter = filterSubject.value;
        const dateFilter = filterDate.value;
        const studentFilter = filterStudent.value.toLowerCase();

        let filteredRecords = records;

        // Apply filters
        if (subjectFilter) {
            filteredRecords = filteredRecords.filter(r => r.subject === subjectFilter);
        }

        if (dateFilter) {
            filteredRecords = filteredRecords.filter(r => {
                const recordDate = new Date(r.timestamp).toISOString().split('T')[0];
                return recordDate === dateFilter;
            });
        }

        if (studentFilter) {
            filteredRecords = filteredRecords.filter(r =>
                r.studentName.toLowerCase().includes(studentFilter) ||
                r.rollNumber.toLowerCase().includes(studentFilter)
            );
        }

        // Sort by timestamp (newest first)
        filteredRecords.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

        attendanceTableBody.innerHTML = '';

        if (filteredRecords.length === 0) {
            attendanceTableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="empty-state">
                        <p>No attendance records found</p>
                    </td>
                </tr>
            `;
            return;
        }

        filteredRecords.forEach(record => {
            const date = new Date(record.timestamp);
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${date.toLocaleDateString()}</td>
                <td>${date.toLocaleTimeString()}</td>
                <td>${record.studentName}</td>
                <td>${record.rollNumber}</td>
                <td>${record.subject}</td>
                <td><span class="success-badge">${record.status}</span></td>
            `;
            attendanceTableBody.appendChild(row);
        });
    }

    // Filter event listeners
    filterSubject.addEventListener('change', loadAttendanceRecords);
    filterDate.addEventListener('change', loadAttendanceRecords);
    filterStudent.addEventListener('input', loadAttendanceRecords);

    // ===================================
    // Export Functionality
    // ===================================

    copyRecordsBtn.addEventListener('click', () => {
        const records = getFilteredRecords();

        if (records.length === 0) {
            alert('No records to copy');
            return;
        }

        let text = 'Date\tTime\tStudent Name\tRoll Number\tSubject\tStatus\n';
        records.forEach(record => {
            const date = new Date(record.timestamp);
            text += `${date.toLocaleDateString()}\t${date.toLocaleTimeString()}\t${record.studentName}\t${record.rollNumber}\t${record.subject}\t${record.status}\n`;
        });

        navigator.clipboard.writeText(text).then(() => {
            alert('Records copied to clipboard!');
        }).catch(() => {
            alert('Failed to copy records');
        });
    });

    downloadExcelBtn.addEventListener('click', () => {
        const records = getFilteredRecords();

        if (records.length === 0) {
            alert('No records to export');
            return;
        }

        const data = records.map(record => {
            const date = new Date(record.timestamp);
            return {
                'Date': date.toLocaleDateString(),
                'Time': date.toLocaleTimeString(),
                'Student Name': record.studentName,
                'Roll Number': record.rollNumber,
                'Subject': record.subject,
                'Status': record.status
            };
        });

        const ws = XLSX.utils.json_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Attendance');

        const filename = `attendance_${new Date().toISOString().split('T')[0]}.xlsx`;
        XLSX.writeFile(wb, filename);
    });

    downloadPdfBtn.addEventListener('click', () => {
        const records = getFilteredRecords();

        if (records.length === 0) {
            alert('No records to export');
            return;
        }

        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();

        doc.setFontSize(18);
        doc.text('Attendance Records', 14, 20);

        doc.setFontSize(10);
        doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 28);

        const tableData = records.map(record => {
            const date = new Date(record.timestamp);
            return [
                date.toLocaleDateString(),
                date.toLocaleTimeString(),
                record.studentName,
                record.rollNumber,
                record.subject,
                record.status
            ];
        });

        doc.autoTable({
            head: [['Date', 'Time', 'Student Name', 'Roll No', 'Subject', 'Status']],
            body: tableData,
            startY: 35,
            theme: 'grid',
            styles: { fontSize: 8 }
        });

        const filename = `attendance_${new Date().toISOString().split('T')[0]}.pdf`;
        doc.save(filename);
    });

    function getFilteredRecords() {
        const records = storage.getAttendanceRecords();
        const subjectFilter = filterSubject.value;
        const dateFilter = filterDate.value;
        const studentFilter = filterStudent.value.toLowerCase();

        let filteredRecords = records;

        if (subjectFilter) {
            filteredRecords = filteredRecords.filter(r => r.subject === subjectFilter);
        }

        if (dateFilter) {
            filteredRecords = filteredRecords.filter(r => {
                const recordDate = new Date(r.timestamp).toISOString().split('T')[0];
                return recordDate === dateFilter;
            });
        }

        if (studentFilter) {
            filteredRecords = filteredRecords.filter(r =>
                r.studentName.toLowerCase().includes(studentFilter) ||
                r.rollNumber.toLowerCase().includes(studentFilter)
            );
        }

        return filteredRecords.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    }

    // ===================================
    // Dashboard Load
    // ===================================

    function loadDashboardData() {
        loadStudentsTable();
        loadSubjects();
        loadAttendanceRecords();
    }
})();
