// SafeAlert - Complete LocalStorage Implementation (French UI)
var app = {
    // Storage keys
    USERS_KEY: 'safealert_users',
    REPORTS_KEY: 'safealert_reports',
    EMERGENCY_CONTACTS_KEY: 'safealert_emergency_contacts',
    SETTINGS_KEY: 'safealert_settings',
    NOTIFICATIONS_KEY: 'safealert_notifications',
    SOS_HISTORY_KEY: 'safealert_sos_history',
    
    // Screen navigation
    navigate: function(screenId) {
        // Hide all screens
        var screens = document.querySelectorAll('.screen');
        screens.forEach(function(screen) {
            screen.classList.remove('active');
            screen.style.display = 'none';
        });
        
        // Show requested screen
        var targetScreen = document.getElementById('screen-' + screenId);
        if (targetScreen) {
            targetScreen.classList.add('active');
            targetScreen.style.display = 'block';
            this.currentScreen = screenId;
        }
    },
    
    // Sidebar
    toggleSidebar: function() {
        var sidebar = document.getElementById('sidebar');
        var overlay = document.getElementById('sidebar-overlay');
        if (sidebar && overlay) {
            sidebar.classList.toggle('active');
            overlay.classList.toggle('active');
        }
    },
    closeSidebar: function() {
        var sidebar = document.getElementById('sidebar');
        var overlay = document.getElementById('sidebar-overlay');
        if (sidebar && overlay) {
            sidebar.classList.remove('active');
            overlay.classList.remove('active');
        }
    },
    
    // SOS countdown
    sosCountdownInterval: null,
    sosCountdownValue: 5,
    startSOSCountdown: function() {
        var timer = document.getElementById('sos-timer');
        var countdown = document.getElementById('sos-countdown');
        if (timer && countdown) {
            this.sosCountdownValue = 5;
            countdown.textContent = this.sosCountdownValue;
            timer.style.display = 'block';
            this.sosCountdownInterval = setInterval(function() {
                this.sosCountdownValue--;
                if (this.sosCountdownValue <= 0) {
                    clearInterval(this.sosCountdownInterval);
                    this.sendSOS();
                } else {
                    countdown.textContent = this.sosCountdownValue;
                }
            }.bind(this), 1000);
        }
    },
    cancelSOSCountdown: function() {
        clearInterval(this.sosCountdownInterval);
        var timer = document.getElementById('sos-timer');
        if (timer) {
            timer.style.display = 'none';
        }
    },
    sendSOS: function() {
        this.cancelSOSCountdown();
        // Add to SOS history
        this.addToSOSHistory();
        // Show SOS confirmation modal
        this.showModal('sos-modal');
        // Update location in modal
        var locationText = document.getElementById('sos-modal-location');
        if (locationText) {
            locationText.textContent = 'Détection en cours...';
            // Try to get real location
            if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(function(position) {
                    locationText.textContent = position.latitude.toFixed(4) + ', ' + position.longitude.toFixed(4);
                }, function() {
                    locationText.textContent = 'Localisation indisponible';
                });
            }
        }
    },
    
    // SOS History
    addToSOSHistory: function() {
        var sosRecord = {
            id: Date.now(),
            timestamp: new Date().toISOString(),
            type: 'sos',
            status: 'sent' // sent, cancelled
        };
        var sosHistory = JSON.parse(localStorage.getItem(this.SOS_HISTORY_KEY) || '[]');
        sosHistory.push(sosRecord);
        localStorage.setItem(this.SOS_HISTORY_KEY, JSON.stringify(sosHistory));
    },
    getSOSHistory: function() {
        return JSON.parse(localStorage.getItem(this.SOS_HISTORY_KEY) || '[]');
    },
    
    // Severity selection
    setSeverity: function(level) {
        // Update hidden input
        var severityInput = document.getElementById('incident-severity');
        if (severityInput) {
            severityInput.value = level;
        }
        // Update button styles
        var buttons = document.querySelectorAll('.severity-btn');
        buttons.forEach(function(btn) {
            btn.classList.remove('active');
            var btnLevel = parseInt(btn.getAttribute('data-level'));
            if (btnLevel === level) {
                btn.classList.add('active');
            }
        });
    },
    
    // Media upload
    triggerMediaUpload: function() {
        var fileInput = document.getElementById('incident-media-input');
        if (fileInput) {
            fileInput.click();
        }
    },
    handleMediaUpload: function(input) {
        var preview = document.getElementById('media-preview');
        if (!preview) return;
        
        // Clear previous preview
        preview.innerHTML = '';
        
        var files = input.files;
        if (files && files.length > 0) {
            for (var i = 0; i < files.length; i++) {
                var file = files[i];
                if (file.type.match('image.*') || file.type.match('video.*')) {
                    var reader = new FileReader();
                    reader.onload = function(e) {
                        var img = document.createElement('img');
                        img.src = e.target.result;
                        img.style.maxWidth = '100px';
                        img.style.maxHeight = '100px';
                        img.style.objectFit = 'cover';
                        img.style.borderRadius = '8px';
                        img.style.margin = '8px';
                        preview.appendChild(img);
                    };
                    reader.readAsDataURL(file);
                }
            }
        }
    },
    
    // Location
    refreshLocation: function() {
        var locationText = document.getElementById('location-text');
        var locationCoords = document.getElementById('location-coords');
        if (locationText && locationCoords) {
            locationText.textContent = 'Détection en cours...';
            locationCoords.textContent = '';
            if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(function(position) {
                    locationText.textContent = 'Localisation détectée';
                    locationCoords.textContent = position.latitude.toFixed(4) + ', ' + position.longitude.toFixed(4);
                }, function(error) {
                    locationText.textContent = 'Impossible de détecter la localisation';
                    locationCoords.textContent = '';
                    console.error('Geolocation error:', error);
                });
            } else {
                locationText.textContent = 'Géolocalisation non supportée';
                locationCoords.textContent = '';
            }
        }
    },
    
    // Auth
    handleLogin: function(e) {
        e.preventDefault();
        var email = document.getElementById('login-email').value.trim();
        var password = document.getElementById('login-password').value.trim();
        
        if (!email || !password) {
            this.showToast('Veuillez remplir tous les champs', 'error');
            return false;
        }
        
        // Get users from localStorage
        var users = this.getUsers();
        var user = users.find(function(u) {
            return u.email === email && u.password === password;
        });
        
        if (user) {
            this.showToast('Connexion réussie !', 'success');
            this.navigate('dashboard');
            // Clear password field
            document.getElementById('login-password').value = '';
            // Update last login
            user.lastLogin = new Date().toISOString();
            this.updateUser(user);
        } else {
            this.showToast('Email ou mot de passe incorrect', 'error');
        }
        return false;
    },
    
    handleRegister: function(e) {
        e.preventDefault();
        var firstname = document.getElementById('reg-firstname').value.trim();
        var lastname = document.getElementById('reg-lastname').value.trim();
        var email = document.getElementById('reg-email').value.trim();
        var phone = document.getElementById('reg-phone').value.trim();
        var password = document.getElementById('reg-password').value.trim();
        var confirmPassword = document.getElementById('reg-password-confirm').value.trim();
        var terms = document.getElementById('terms-accepted').checked;
        
        if (!firstname || !lastname || !email || !phone || !password || !confirmPassword) {
            this.showToast('Veuillez remplir tous les champs', 'error');
            return false;
        }
        
        if (!terms) {
            this.showToast('Vous devez accepter les conditions d\'utilisation', 'error');
            return false;
        }
        
        if (password !== confirmPassword) {
            this.showToast('Les mots de passe ne correspondent pas', 'error');
            return false;
        }
        
        if (password.length < 8) {
            this.showToast('Le mot de passe doit contenir au moins 8 caractères', 'error');
            return false;
        }
        
        // Check if user already exists
        var users = this.getUsers();
        if (users.find(function(u) { return u.email === email; })) {
            this.showToast('Un compte avec cet email existe déjà', 'error');
            return false;
        }
        
        // Add new user
        var newUser = {
            id: Date.now(),
            firstname: firstname,
            lastname: lastname,
            email: email,
            phone: phone,
            password: password, // In real app, hash this!
            createdAt: new Date().toISOString(),
            lastLogin: new Date().toISOString()
        };
        var updatedUsers = this.addUser(newUser);
        
        this.showToast('Compte créé avec succès ! Vous pouvez maintenant vous connecter', 'success');
        this.navigate('login');
        // Clear form
        e.target.reset();
        return false;
    },
    
    handleForgotPassword: function(e) {
        e.preventDefault();
        var email = document.getElementById('forgot-email').value.trim();
        if (!email) {
            this.showToast('Veuillez entrer votre email', 'error');
            return false;
        }
        // In real app, send reset email
        this.showToast('Un lien de réinitialisation a été envoyé à ' + email, 'info');
        return false;
    },
    
    // User management
    getUsers: function() {
        return JSON.parse(localStorage.getItem(this.USERS_KEY) || '[]');
    },
    addUser: function(user) {
        var users = this.getUsers();
        users.push(user);
        localStorage.setItem(this.USERS_KEY, JSON.stringify(users));
        return users;
    },
    updateUser: function(updatedUser) {
        var users = this.getUsers();
        var index = users.findIndex(u => u.id === updatedUser.id);
        if (index !== -1) {
            users[index] = updatedUser;
            localStorage.setItem(this.USERS_KEY, JSON.stringify(users));
        }
        return users;
    },
    
    // Report
    submitReport: function(e) {
        e.preventDefault();
        var incidentType = document.getElementById('incident-type').value;
        var severity = document.getElementById('incident-severity').value;
        var description = document.getElementById('incident-description').value.trim();
        var anonymous = document.getElementById('anonymous-report').checked;
        var alertNearby = document.getElementById('alert-nearby').checked;
        
        if (!incidentType) {
            this.showToast('Veuillez sélectionner un type d\'incident', 'error');
            return false;
        }
        if (!severity) {
            this.showToast('Veuillez sélectionner une gravité', 'error');
            return false;
        }
        if (!description) {
            this.showToast('Veuillez fournir une description', 'error');
            return false;
        }
        
        // Get location
        var locationText = document.getElementById('location-text').textContent;
        var locationCoords = document.getElementById('location-coords').textContent;
        
        // Get media files
        var mediaInput = document.getElementById('incident-media-input');
        var mediaFiles = [];
        if (mediaInput && mediaInput.files) {
            for (var i = 0; i < mediaInput.files.length; i++) {
                var file = mediaInput.files[i];
                mediaFiles.push({
                    name: file.name,
                    type: file.type,
                    size: file.size,
                    // We can't store the actual file in localStorage easily, so just metadata
                });
            }
        }
        
        // Create report
        var report = {
            id: Date.now(),
            type: incidentType,
            severity: parseInt(severity),
            description: description,
            location: {
                text: locationText,
                coords: locationCoords
            },
            media: mediaFiles,
            anonymous: anonymous,
            alertNearby: alertNearby,
            timestamp: new Date().toISOString(),
            status: 'pending' // pending, resolved, false-alert
        };
        
        // Save report
        var reports = this.addReport(report);
        
        this.showToast('Signalement envoyé avec succès !', 'success');
        this.navigate('dashboard');
        // Reset form
        document.getElementById('report-form').reset();
        var preview = document.getElementById('media-preview');
        if (preview) preview.innerHTML = '';
        var severityInput = document.getElementById('incident-severity');
        if (severityInput) severityInput.value = '';
        var severityButtons = document.querySelectorAll('.severity-btn');
        severityButtons.forEach(function(btn) { btn.classList.remove('active'); });
        return false;
    },
    
    // Report management
    getReports: function() {
        return JSON.parse(localStorage.getItem(this.REPORTS_KEY) || '[]');
    },
    addReport: function(report) {
        var reports = this.getReports();
        reports.push(report);
        localStorage.setItem(this.REPORTS_KEY, JSON.stringify(reports));
        return reports;
    },
    updateReport: function(updatedReport) {
        var reports = this.getReports();
        var index = reports.findIndex(r => r.id === updatedReport.id);
        if (index !== -1) {
            reports[index] = updatedReport;
            localStorage.setItem(this.REPORTS_KEY, JSON.stringify(reports));
        }
        return reports;
    },
    deleteReport: function(reportId) {
        var reports = this.getReports();
        reports = reports.filter(r => r.id !== reportId);
        localStorage.setItem(this.REPORTS_KEY, JSON.stringify(reports));
        return reports;
    },
    
    // Emergency Contacts
    getEmergencyContacts: function() {
        return JSON.parse(localStorage.getItem(this.EMERGENCY_CONTACTS_KEY) || '[]');
    },
    addEmergencyContact: function(contact) {
        var contacts = this.getEmergencyContacts();
        contacts.push(contact);
        localStorage.setItem(this.EMERGENCY_CONTACTS_KEY, JSON.stringify(contacts));
        return contacts;
    },
    updateEmergencyContact: function(updatedContact) {
        var contacts = this.getEmergencyContacts();
        var index = contacts.findIndex(c => c.id === updatedContact.id);
        if (index !== -1) {
            contacts[index] = updatedContact;
            localStorage.setItem(this.EMERGENCY_CONTACTS_KEY, JSON.stringify(contacts));
        }
        return contacts;
    },
    removeEmergencyContact: function(contactId) {
        var contacts = this.getEmergencyContacts();
        contacts = contacts.filter(c => c.id !== contactId);
        localStorage.setItem(this.EMERGENCY_CONTACTS_KEY, JSON.stringify(contacts));
        return contacts;
    },
    
    // Settings
    getSettings: function() {
        var settings = localStorage.getItem(this.SETTINGS_KEY);
        if (settings) {
            return JSON.parse(settings);
        }
        // Default settings
        return {
            notifications: true,
            sound: true,
            vibration: true,
            autoDetect: true,
            confirmBeforeSend: true,
            locationSharing: true
        };
    },
    saveSettings: function(settings) {
        localStorage.setItem(this.SETTINGS_KEY, JSON.stringify(settings));
        return settings;
    },
    updateSetting: function(key, value) {
        var settings = this.getSettings();
        settings[key] = value;
        return this.saveSettings(settings);
    },
    
    // Notifications
    getNotifications: function() {
        return JSON.parse(localStorage.getItem(this.NOTIFICATIONS_KEY) || '[]');
    },
    addNotification: function(notification) {
        var notifications = this.getNotifications();
        // Add timestamp if not present
        if (!notification.timestamp) {
            notification.timestamp = new Date().toISOString();
        }
        // Add read status if not present
        if (notification.read === undefined) {
            notification.read = false;
        }
        notifications.push(notification);
        localStorage.setItem(this.NOTIFICATIONS_KEY, JSON.stringify(notifications));
        // Update badge count
        this.updateNotificationBadge();
        return notifications;
    },
    markNotificationAsRead: function(notificationId) {
        var notifications = this.getNotifications();
        var index = notifications.findIndex(n => n.id === notificationId);
        if (index !== -1) {
            notifications[index].read = true;
            localStorage.setItem(this.NOTIFICATIONS_KEY, JSON.stringify(notifications));
            this.updateNotificationBadge();
        }
        return notifications;
    },
    clearNotifications: function() {
        localStorage.setItem(this.NOTIFICATIONS_KEY, JSON.stringify([]));
        this.updateNotificationBadge();
        return [];
    },
    updateNotificationBadge: function() {
        var notifications = this.getNotifications();
        var unreadCount = notifications.filter(n => !n.read).length;
        var badge = document.getElementById('notif-badge');
        if (badge) {
            badge.textContent = unreadCount;
            // Hide badge if zero
            if (unreadCount === 0) {
                badge.style.display = 'none';
            } else {
                badge.style.display = 'block';
            }
        }
    },
    
    // Toast
    showToast: function(message, type) {
        // Remove any existing toast
        var existingToast = document.querySelector('.toast');
        if (existingToast) {
            existingToast.remove();
        }
        
        var toast = document.createElement('div');
        toast.className = 'toast toast-' + type;
        toast.textContent = message;
        
        var container = document.getElementById('toast-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'toast-container';
            document.body.appendChild(container);
        }
        
        container.appendChild(toast);
        
        // Also add as notification if it's important
        if (type === 'success' || type === 'error') {
            this.addNotification({
                id: Date.now(),
                message: message,
                type: type,
                read: false
            });
        }
        
        // Remove after 3 seconds
        setTimeout(function() {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 3000);
    },
    
    // Modal
    showModal: function(modalId) {
        var modal = document.getElementById(modalId);
        var overlay = document.getElementById('modal-overlay');
        if (modal && overlay) {
            modal.style.display = 'block';
            overlay.style.display = 'block';
        }
    },
    closeModal: function(modalId) {
        var modal = document.getElementById(modalId);
        var overlay = document.getElementById('modal-overlay');
        if (modal && overlay) {
            modal.style.display = 'none';
            overlay.style.display = 'none';
        }
    },
    closeAllModals: function() {
        var modals = document.querySelectorAll('.modal');
        var overlay = document.getElementById('modal-overlay');
        modals.forEach(function(modal) {
            modal.style.display = 'none';
        });
        if (overlay) {
            overlay.style.display = 'none';
        }
    },
    
    // Other actions
    requestHelp: function() {
        this.showToast('Demande d\'aide envoyée à vos contacts d\'urgence', 'info');
        // Add notification
        this.addNotification({
            id: Date.now(),
            message: 'Demande d\'aide envoyée',
            type: 'info',
            read: false
        });
    },
    triggerSafeCheck: function() {
        this.showToast('Vérification de sécurité initiée', 'info');
        // In real app, start periodic check-ins
        // Add notification
        this.addNotification({
            id: Date.now(),
            message: 'Vérification de sécurité initiée',
            type: 'info',
            read: false
        });
    },
    filterHistory: function() {
        var filter = document.getElementById('history-filter').value;
        // In real app, filter the history list
        this.showToast('Filtre appliqué : ' + filter, 'info');
    },
    confirmReset: function() {
        if (confirm('Êtes-vous sûr de vouloir supprimer toutes les données ? Cette action est irréversible.')) {
            localStorage.removeItem(this.USERS_KEY);
            localStorage.removeItem(this.REPORTS_KEY);
            localStorage.removeItem(this.EMERGENCY_CONTACTS_KEY);
            localStorage.removeItem(this.SETTINGS_KEY);
            localStorage.removeItem(this.NOTIFICATIONS_KEY);
            localStorage.removeItem(this.SOS_HISTORY_KEY);
            this.showToast('Toutes les données ont été supprimées', 'success');
            // Refresh dashboard stats if needed
            var dashboard = document.getElementById('screen-dashboard');
            if (dashboard && dashboard.style.display === 'block') {
                // Update stats
                this.updateDashboardStats();
                // Update notification badge
                this.updateNotificationBadge();
            }
        }
    },
    exportData: function() {
        var data = {
            users: this.getUsers(),
            reports: this.getReports(),
            emergencyContacts: this.getEmergencyContacts(),
            settings: this.getSettings(),
            notifications: this.getNotifications(),
            sosHistory: this.getSOSHistory(),
            exportDate: new Date().toISOString()
        };
        var dataStr = JSON.stringify(data, null, 2);
        var dataBlob = new Blob([dataStr], {type: 'application/json'});
        var url = URL.createObjectURL(dataBlob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'safealert_export_' + new Date().toISOString().slice(0,10) + '.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        this.showToast('Données exportées avec succès', 'success');
    },
    logout: function() {
        this.navigate('welcome');
    },
    
    // NEW: Photo capture functionality (keep existing)
    takePhoto: function() {
        console.log('takePhoto appelé');
        // Check if camera is available
        if (!('mediaDevices' in navigator && 'getUserMedia' in navigator.mediaDevices)) {
            this.showToast('Caméra non disponible sur cet appareil', 'error');
            return;
        }
        
        // Create video element for camera preview
        var video = document.createElement('video');
        video.style.position = 'fixed';
        video.style.top = '0';
        video.style.left = '0';
        video.style.width = '100vw';
        video.style.height = '100vh';
        video.style.background = '#000';
        video.style.zIndex = '1000';
        video.autoplay = true;
        video.playsInline = true;
        
        // Create capture button
        var captureBtn = document.createElement('button');
        captureBtn.innerHTML = '<i class="fas fa-camera"></i> Capturer';
        captureBtn.style.position = 'fixed';
        captureBtn.style.bottom = '20px';
        captureBtn.style.left = '50%';
        captureBtn.style.transform = 'translateX(-50%)';
        captureBtn.style.background = '#dc3545';
        captureBtn.style.color = 'white';
        captureBtn.style.border = 'none';
        captureBtn.style.padding = '12px 24px';
        captureBtn.style.borderRadius = '30px';
        captureBtn.style.fontSize = '16px';
        captureBtn.style.cursor = 'pointer';
        captureBtn.style.zIndex = '1001';
        
        // Create close button
        var closeBtn = document.createElement('button');
        closeBtn.innerHTML = '<i class="fas fa-times"></i> Annuler';
        closeBtn.style.position = 'fixed';
        closeBtn.style.top = '20px';
        closeBtn.style.right = '20px';
        closeBtn.style.background = 'rgba(0,0,0,0.5)';
        closeBtn.style.color = 'white';
        closeBtn.style.border = 'none';
        closeBtn.style.padding = '8px 16px';
        closeBtn.style.borderRadius = '20px';
        closeBtn.style.fontSize = '14px';
        closeBtn.style.cursor = 'pointer';
        closeBtn.style.zIndex = '1001';
        
        // Add elements to body
        document.body.appendChild(video);
        document.body.appendChild(captureBtn);
        document.body.appendChild(closeBtn);
        
        // Start camera
        navigator.mediaDevices.getUserMedia({ video: true })
            .then(function(stream) {
                video.srcObject = stream;
                
                // Handle capture button click
                captureBtn.onclick = function() {
                    // Create canvas to capture image
                    var canvas = document.createElement('canvas');
                    canvas.width = video.videoWidth;
                    canvas.height = video.videoHeight;
                    var ctx = canvas.getContext('2d');
                    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                    
                    // Convert to blob
                    canvas.toBlob(function(blob) {
                        // Stop camera stream
                        stream.getTracks().forEach(function(track) {
                            track.stop();
                        });
                        
                        // Clean up UI
                        document.body.removeChild(video);
                        document.body.removeChild(captureBtn);
                        document.body.removeChild(closeBtn);
                        
                        // Create file object from blob
                        var file = new File([blob], 'preuve_photo_' + Date.now() + '.jpg', {
                            type: 'image/jpeg',
                            lastModified: Date.now()
                        });
                        
                        // Add to media preview
                        var preview = document.getElementById('media-preview');
                        if (preview) {
                            var imgURL = URL.createObjectURL(file);
                            var img = document.createElement('img');
                            img.src = imgURL;
                            img.style.maxWidth = '100px';
                            img.style.maxHeight = '100px';
                            img.style.objectFit = 'cover';
                            img.style.borderRadius = '8px';
                            preview.appendChild(img);
                            
                            // Also update the hidden file input
                            var fileInput = document.getElementById('incident-media-input');
                            if (fileInput) {
                                // Create a DataTransfer object to add file to input
                                var dataTransfer = new DataTransfer();
                                dataTransfer.items.add(file);
                                fileInput.files = dataTransfer.files;
                            }
                        }
                        
                        this.showToast('Photo capturée avec succès !', 'success');
                    }.bind(this), 'image/jpeg');
                }.bind(this);
                
                // Handle close button click
                closeBtn.onclick = function() {
                    // Stop camera stream
                    stream.getTracks().forEach(function(track) {
                        track.stop();
                    });
                    
                    // Clean up UI
                    document.body.removeChild(video);
                    document.body.removeChild(captureBtn);
                    document.body.removeChild(closeBtn);
                    
                    this.showToast('Capture photo annulée', 'info');
                }.bind(this);
            }.bind(this))
            .catch(function(err) {
                console.error('Camera error:', err);
                this.showToast('Impossible d\'accéder à la caméra : ' + err.message, 'error');
                
                // Clean up if already added
                if (video.parentNode) document.body.removeChild(video);
                if (captureBtn.parentNode) document.body.removeChild(captureBtn);
                if (closeBtn.parentNode) document.body.removeChild(closeBtn);
        }.bind(this));
    },
    
    // Initialize dashboard stats
    updateDashboardStats: function() {
        var reports = this.getReports();
        var total = reports.length;
        var active = reports.filter(function(r) { return r.status === 'pending'; }).length;
        var resolved = reports.filter(function(r) { return r.status === 'resolved'; }).length;
        var falseAlert = reports.filter(function(r) { return r.status === 'false-alert'; }).length;
        
        document.getElementById('stat-total').textContent = total;
        document.getElementById('stat-active').textContent = active;
        document.getElementById('stat-resolved').textContent = resolved;
        document.getElementById('stat-false').textContent = falseAlert;
        
        // Also update history stats
        document.getElementById('history-total').textContent = total;
        var monthStart = new Date();
        monthStart.setDate(1);
        monthStart.setHours(0,0,0,0);
        var thisMonth = reports.filter(function(r) {
            return new Date(r.timestamp) >= monthStart;
        }).length;
        document.getElementById('history-month').textContent = thisMonth;
        var resolvedPct = total > 0 ? Math.round((resolved / total) * 100) : 0;
        document.getElementById('history-rate').textContent = resolvedPct + '%';
    }
};

// Initialize on load
document.addEventListener('DOMContentLoaded', function() {
    try {
        // Hide splash screen
        var splash = document.getElementById('splash-screen');
        if (splash) {
            splash.style.display = 'none';
        }
        
        // Show welcome screen
        var welcome = document.getElementById('screen-welcome');
        if (welcome) {
            // First hide all screens
            var screens = document.querySelectorAll('.screen');
            screens.forEach(function(screen) {
                screen.classList.remove('active');
                screen.style.display = 'none';
            });
            
            // Then show welcome
            welcome.classList.add('active');
            welcome.style.display = 'block';
        }
        
        // Initialize notification badge
        app.updateNotificationBadge();
        
        // Initialize dashboard stats if on dashboard
        if (document.getElementById('screen-dashboard') && 
            document.getElementById('screen-dashboard').style.display !== 'none') {
            app.updateDashboardStats();
        }
        
        console.log('SafeAlert chargé avec stockage local');
    } catch (e) {
        console.error('Erreur lors de l\'initialisation de SafeAlert:', e);
        // Last resort: just show welcome screen
        var welcome = document.getElementById('screen-welcome');
        if (welcome) {
            welcome.style.display = 'block';
        }
    }
});
