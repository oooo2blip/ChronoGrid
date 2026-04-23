// ChronoGrid - 通知系统模块

const NotificationSystem = {
    show(title, message) {
        const existingNotifications = document.querySelectorAll('.notification');
        for (let notif of existingNotifications) {
            const notifTitle = notif.querySelector('.notification-title').textContent;
            const notifMessage = notif.querySelector('.notification-message').textContent;
            if (notifTitle === title && notifMessage === message) {
                return;
            }
        }
        
        const notification = document.createElement('div');
        notification.className = 'notification';
        notification.innerHTML = `
            <span class="notification-icon">🔔</span>
            <div class="notification-content">
                <div class="notification-title">${Utils.escapeHtml(title)}</div>
                <div class="notification-message">${Utils.escapeHtml(message)}</div>
            </div>
        `;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease forwards';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 3000);
        
        this.ensureSlideOutStyle();
    },
    
    showWithIcon(title, message, icon, priority) {
        const existingNotifications = document.querySelectorAll('.notification');
        for (let notif of existingNotifications) {
            const notifTitle = notif.querySelector('.notification-title').textContent;
            const notifMessage = notif.querySelector('.notification-message').textContent;
            if (notifTitle === title && notifMessage === message) {
                return;
            }
        }
        
        const notification = document.createElement('div');
        notification.className = 'notification';
        
        let borderColor = 'var(--gray-600)';
        if (priority >= 3) {
            borderColor = 'var(--red-500)';
            notification.style.backgroundColor = 'var(--red-50)';
        } else if (priority >= 2) {
            borderColor = 'var(--orange-500)';
            notification.style.backgroundColor = 'var(--orange-50)';
        }
        
        notification.style.borderLeftColor = borderColor;
        
        notification.innerHTML = `
            <span class="notification-icon">${icon}</span>
            <div class="notification-content">
                <div class="notification-title">${Utils.escapeHtml(title)}</div>
                <div class="notification-message">${Utils.escapeHtml(message)}</div>
            </div>
        `;
        
        document.body.appendChild(notification);
        
        let displayTime = 5000;
        if (priority >= 3) {
            displayTime = 10000;
        } else if (priority >= 2) {
            displayTime = 7000;
        }
        
        setTimeout(() => {
            notification.style.animation = 'slideOut 0.3s ease forwards';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, displayTime);
        
        this.ensureSlideOutStyle();
    },
    
    ensureSlideOutStyle() {
        if (!document.getElementById('slide-out-style')) {
            const style = document.createElement('style');
            style.id = 'slide-out-style';
            style.textContent = `
                @keyframes slideOut {
                    from {
                        opacity: 1;
                        transform: translateX(0);
                    }
                    to {
                        opacity: 0;
                        transform: translateX(100px);
                    }
                }
            `;
            document.head.appendChild(style);
        }
    },
    
    showNotification(title, message) {
        return this.show(title, message);
    },
    
    showNotificationWithIcon(title, message, icon, priority) {
        return this.showWithIcon(title, message, icon, priority);
    }
};

window.NotificationSystem = NotificationSystem;
