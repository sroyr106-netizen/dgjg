// Face Detection and Recognition Module
(function () {
    'use strict';

    // Face-api.js model paths (CDN)
    const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api/model/';

    let modelsLoaded = false;
    let currentStream = null;

    // ===================================
    // Load Face Detection Models
    // ===================================

    const loadModels = async () => {
        if (modelsLoaded) return true;

        try {
            console.log('Loading face detection models...');

            await Promise.all([
                faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL),
                faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
                faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL)
            ]);

            modelsLoaded = true;
            console.log('Face detection models loaded successfully');
            return true;
        } catch (error) {
            console.error('Error loading face detection models:', error);
            return false;
        }
    };

    // ===================================
    // Camera Management
    // ===================================

    const startCamera = async (videoElement, preferFrontCamera = true) => {
        try {
            // Stop any existing stream
            if (currentStream) {
                currentStream.getTracks().forEach(track => track.stop());
            }

            // Constraints for camera
            const constraints = {
                video: {
                    facingMode: preferFrontCamera ? 'user' : 'environment',
                    width: { ideal: 1280 },
                    height: { ideal: 720 }
                },
                audio: false
            };

            currentStream = await navigator.mediaDevices.getUserMedia(constraints);
            videoElement.srcObject = currentStream;

            return new Promise((resolve) => {
                videoElement.onloadedmetadata = () => {
                    videoElement.play();
                    resolve(true);
                };
            });
        } catch (error) {
            console.error('Error accessing camera:', error);
            throw new Error('Unable to access camera. Please grant camera permissions.');
        }
    };

    const stopCamera = () => {
        if (currentStream) {
            currentStream.getTracks().forEach(track => track.stop());
            currentStream = null;
        }
    };

    const switchCamera = async (videoElement) => {
        if (!currentStream) return;

        const currentFacingMode = currentStream.getVideoTracks()[0].getSettings().facingMode;
        const newFacingMode = currentFacingMode === 'user' ? 'environment' : 'user';

        await startCamera(videoElement, newFacingMode === 'user');
    };

    // ===================================
    // Face Detection
    // ===================================

    const detectFace = async (videoElement) => {
        try {
            const detection = await faceapi
                .detectSingleFace(videoElement)
                .withFaceLandmarks()
                .withFaceDescriptor();

            return detection;
        } catch (error) {
            console.error('Error detecting face:', error);
            return null;
        }
    };

    const detectAllFaces = async (videoElement) => {
        try {
            const detections = await faceapi
                .detectAllFaces(videoElement)
                .withFaceLandmarks()
                .withFaceDescriptors();

            return detections;
        } catch (error) {
            console.error('Error detecting faces:', error);
            return [];
        }
    };

    // ===================================
    // Face Recognition
    // ===================================

    const extractFaceDescriptor = async (videoElement) => {
        await loadModels();

        const detection = await detectFace(videoElement);

        if (detection) {
            return detection.descriptor;
        }

        return null;
    };

    const compareFaces = (descriptor1, descriptor2, threshold = 0.6) => {
        if (!descriptor1 || !descriptor2) return false;

        const distance = faceapi.euclideanDistance(descriptor1, descriptor2);
        return distance < threshold;
    };

    const findBestMatch = async (capturedDescriptor, storedDescriptors, threshold = 0.6) => {
        if (!capturedDescriptor || !storedDescriptors || storedDescriptors.length === 0) {
            return null;
        }

        let bestMatch = null;
        let minDistance = threshold;

        for (const stored of storedDescriptors) {
            const distance = faceapi.euclideanDistance(capturedDescriptor, stored.descriptor);

            if (distance < minDistance) {
                minDistance = distance;
                bestMatch = {
                    rollNumber: stored.rollNumber,
                    distance: distance,
                    confidence: ((1 - distance) * 100).toFixed(2)
                };
            }
        }

        return bestMatch;
    };

    // ===================================
    // Canvas Overlay for Face Detection
    // ===================================

    const drawDetection = (canvas, videoElement, detection) => {
        const displaySize = {
            width: videoElement.videoWidth,
            height: videoElement.videoHeight
        };

        faceapi.matchDimensions(canvas, displaySize);

        const resizedDetection = faceapi.resizeResults(detection, displaySize);

        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        faceapi.draw.drawDetections(canvas, resizedDetection);
        faceapi.draw.drawFaceLandmarks(canvas, resizedDetection);
    };

    const clearCanvas = (canvas) => {
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    };

    // ===================================
    // Capture Image from Video
    // ===================================

    const captureImage = (videoElement) => {
        const canvas = document.createElement('canvas');
        canvas.width = videoElement.videoWidth;
        canvas.height = videoElement.videoHeight;

        const ctx = canvas.getContext('2d');
        ctx.drawImage(videoElement, 0, 0);

        return canvas.toDataURL('image/jpeg', 0.9);
    };

    // ===================================
    // Continuous Detection Loop
    // ===================================

    let detectionInterval = null;

    const startDetectionLoop = async (videoElement, canvas, onDetection, interval = 500) => {
        await loadModels();

        if (detectionInterval) {
            clearInterval(detectionInterval);
        }

        detectionInterval = setInterval(async () => {
            const detection = await detectFace(videoElement);

            if (detection && canvas) {
                drawDetection(canvas, videoElement, detection);
            } else if (canvas) {
                clearCanvas(canvas);
            }

            if (onDetection) {
                onDetection(detection);
            }
        }, interval);
    };

    const stopDetectionLoop = () => {
        if (detectionInterval) {
            clearInterval(detectionInterval);
            detectionInterval = null;
        }
    };

    // ===================================
    // Utility Functions
    // ===================================

    const checkCameraSupport = () => {
        return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
    };

    const getAvailableCameras = async () => {
        try {
            const devices = await navigator.mediaDevices.enumerateDevices();
            return devices.filter(device => device.kind === 'videoinput');
        } catch (error) {
            console.error('Error enumerating devices:', error);
            return [];
        }
    };

    // ===================================
    // Exports
    // ===================================

    window.faceDetection = {
        loadModels,
        startCamera,
        stopCamera,
        switchCamera,
        detectFace,
        detectAllFaces,
        extractFaceDescriptor,
        compareFaces,
        findBestMatch,
        drawDetection,
        clearCanvas,
        captureImage,
        startDetectionLoop,
        stopDetectionLoop,
        checkCameraSupport,
        getAvailableCameras
    };
})();
