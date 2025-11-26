// Storage Management - localStorage and IndexedDB
(function () {
    'use strict';

    // ===================================
    // IndexedDB for Face Descriptors
    // ===================================

    const DB_NAME = 'AttendanceDB';
    const DB_VERSION = 1;
    const STORE_NAME = 'faceDescriptors';

    let db = null;

    // Initialize IndexedDB
    const initDB = () => {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, DB_VERSION);

            request.onerror = () => reject(request.error);
            request.onsuccess = () => {
                db = request.result;
                resolve(db);
            };

            request.onupgradeneeded = (event) => {
                const database = event.target.result;
                if (!database.objectStoreNames.contains(STORE_NAME)) {
                    database.createObjectStore(STORE_NAME, { keyPath: 'rollNumber' });
                }
            };
        });
    };

    // Save face descriptor
    const saveFaceDescriptor = (rollNumber, descriptor) => {
        return new Promise((resolve, reject) => {
            if (!db) {
                reject(new Error('Database not initialized'));
                return;
            }

            const transaction = db.transaction([STORE_NAME], 'readwrite');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.put({ rollNumber, descriptor: Array.from(descriptor) });

            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    };

    // Get face descriptor
    const getFaceDescriptor = (rollNumber) => {
        return new Promise((resolve, reject) => {
            if (!db) {
                reject(new Error('Database not initialized'));
                return;
            }

            const transaction = db.transaction([STORE_NAME], 'readonly');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.get(rollNumber);

            request.onsuccess = () => {
                if (request.result) {
                    resolve(new Float32Array(request.result.descriptor));
                } else {
                    resolve(null);
                }
            };
            request.onerror = () => reject(request.error);
        });
    };

    // Get all face descriptors
    const getAllFaceDescriptors = () => {
        return new Promise((resolve, reject) => {
            if (!db) {
                reject(new Error('Database not initialized'));
                return;
            }

            const transaction = db.transaction([STORE_NAME], 'readonly');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.getAll();

            request.onsuccess = () => {
                const results = request.result.map(item => ({
                    rollNumber: item.rollNumber,
                    descriptor: new Float32Array(item.descriptor)
                }));
                resolve(results);
            };
            request.onerror = () => reject(request.error);
        });
    };

    // Delete face descriptor
    const deleteFaceDescriptor = (rollNumber) => {
        return new Promise((resolve, reject) => {
            if (!db) {
                reject(new Error('Database not initialized'));
                return;
            }

            const transaction = db.transaction([STORE_NAME], 'readwrite');
            const store = transaction.objectStore(STORE_NAME);
            const request = store.delete(rollNumber);

            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    };

    // ===================================
    // localStorage for Student Data
    // ===================================

    // Get all students
    const getStudents = () => {
        const students = localStorage.getItem('students');
        return students ? JSON.parse(students) : [];
    };

    // Save students
    const saveStudents = (students) => {
        localStorage.setItem('students', JSON.stringify(students));
    };

    // Add student
    const addStudent = (student) => {
        const students = getStudents();
        students.push(student);
        saveStudents(students);
    };

    // Update student
    const updateStudent = (rollNumber, updatedData) => {
        const students = getStudents();
        const index = students.findIndex(s => s.rollNumber === rollNumber);
        if (index !== -1) {
            students[index] = { ...students[index], ...updatedData };
            saveStudents(students);
            return true;
        }
        return false;
    };

    // Delete student
    const deleteStudent = (rollNumber) => {
        const students = getStudents();
        const filtered = students.filter(s => s.rollNumber !== rollNumber);
        saveStudents(filtered);
        deleteFaceDescriptor(rollNumber);
    };

    // Get student by roll number
    const getStudentByRollNumber = (rollNumber) => {
        const students = getStudents();
        return students.find(s => s.rollNumber === rollNumber);
    };

    // ===================================
    // Subject Management
    // ===================================

    // Get all subjects
    const getSubjects = () => {
        const subjects = localStorage.getItem('subjects');
        return subjects ? JSON.parse(subjects) : [];
    };

    // Save subjects
    const saveSubjects = (subjects) => {
        localStorage.setItem('subjects', JSON.stringify(subjects));
    };

    // Add subject
    const addSubject = (subject) => {
        const subjects = getSubjects();
        if (!subjects.includes(subject)) {
            subjects.push(subject);
            saveSubjects(subjects);
            return true;
        }
        return false;
    };

    // Delete subject
    const deleteSubject = (subject) => {
        const subjects = getSubjects();
        const filtered = subjects.filter(s => s !== subject);
        saveSubjects(filtered);
    };

    // ===================================
    // Attendance Records
    // ===================================

    // Get all attendance records
    const getAttendanceRecords = () => {
        const records = localStorage.getItem('attendanceRecords');
        return records ? JSON.parse(records) : [];
    };

    // Save attendance records
    const saveAttendanceRecords = (records) => {
        localStorage.setItem('attendanceRecords', JSON.stringify(records));
    };

    // Add attendance record
    const addAttendanceRecord = (record) => {
        const records = getAttendanceRecords();
        records.push(record);
        saveAttendanceRecords(records);
    };

    // Get attendance by student
    const getAttendanceByStudent = (rollNumber) => {
        const records = getAttendanceRecords();
        return records.filter(r => r.rollNumber === rollNumber);
    };

    // Get attendance by subject
    const getAttendanceBySubject = (subject) => {
        const records = getAttendanceRecords();
        return records.filter(r => r.subject === subject);
    };

    // Delete attendance records for student
    const deleteAttendanceByStudent = (rollNumber) => {
        const records = getAttendanceRecords();
        const filtered = records.filter(r => r.rollNumber !== rollNumber);
        saveAttendanceRecords(filtered);
    };

    // ===================================
    // Admin Credentials
    // ===================================

    // Initialize default admin credentials
    const initAdmin = () => {
        if (!localStorage.getItem('adminCredentials')) {
            localStorage.setItem('adminCredentials', JSON.stringify({
                username: 'admin',
                password: 'admin123'
            }));
        }
    };

    // Verify admin login
    const verifyAdmin = (username, password) => {
        const credentials = JSON.parse(localStorage.getItem('adminCredentials'));
        return credentials.username === username && credentials.password === password;
    };

    // Update admin credentials
    const updateAdminCredentials = (newUsername, newPassword) => {
        localStorage.setItem('adminCredentials', JSON.stringify({
            username: newUsername,
            password: newPassword
        }));
    };

    // ===================================
    // Exports
    // ===================================

    window.storage = {
        // Database
        initDB,
        saveFaceDescriptor,
        getFaceDescriptor,
        getAllFaceDescriptors,
        deleteFaceDescriptor,

        // Students
        getStudents,
        addStudent,
        updateStudent,
        deleteStudent,
        getStudentByRollNumber,

        // Subjects
        getSubjects,
        addSubject,
        deleteSubject,

        // Attendance
        getAttendanceRecords,
        addAttendanceRecord,
        getAttendanceByStudent,
        getAttendanceBySubject,
        deleteAttendanceByStudent,

        // Admin
        initAdmin,
        verifyAdmin,
        updateAdminCredentials
    };

    // Initialize admin on load
    initAdmin();

    // Initialize IndexedDB
    initDB().catch(err => console.error('Failed to initialize IndexedDB:', err));
})();
