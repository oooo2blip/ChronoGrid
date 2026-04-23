// ChronoGrid - 工具函数模块

const Utils = {
    formatDate(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    },
    
    parseDate(dateStr) {
        if (!dateStr) return null;
        return new Date(dateStr);
    },
    
    isOverdue(dueDate) {
        if (!dueDate) return false;
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const due = new Date(dueDate);
        return due < today;
    },
    
    isToday(dateStr) {
        if (!dateStr) return false;
        const today = new Date();
        const date = new Date(dateStr);
        return today.toDateString() === date.toDateString();
    },
    
    formatDisplayDate(dateStr) {
        if (!dateStr) return '';
        const date = new Date(dateStr);
        return date.toLocaleDateString('zh-CN', { 
            month: 'numeric', 
            day: 'numeric' 
        });
    },
    
    formatFullDate(dateStr) {
        if (!dateStr) return '';
        const date = new Date(dateStr);
        return date.toLocaleDateString('zh-CN', { 
            year: 'numeric',
            month: 'long', 
            day: 'numeric',
            weekday: 'long'
        });
    },
    
    truncateText(text, maxLength) {
        if (!text || text.length <= maxLength) return text;
        return text.substring(0, maxLength) + '...';
    },
    
    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    },
    
    loadRemindedTasks() {
        try {
            const saved = localStorage.getItem('chronogrid_reminded');
            if (saved) {
                return JSON.parse(saved);
            }
        } catch (e) {
            console.error('加载提醒记录失败:', e);
        }
        return {};
    },
    
    saveRemindedTasks(remindedTasks) {
        try {
            localStorage.setItem('chronogrid_reminded', JSON.stringify(remindedTasks));
        } catch (e) {
            console.error('保存提醒记录失败:', e);
        }
    },
    
    requestNotificationPermission() {
        if ('Notification' in window && Notification.permission === 'default') {
            const requestPermission = function() {
                Notification.requestPermission().then(permission => {
                    console.log('通知权限:', permission);
                });
                document.removeEventListener('click', requestPermission);
            };
            
            document.addEventListener('click', requestPermission, { once: true });
        }
    },
    
    getPriorityText(priority) {
        const texts = { low: '低', medium: '中', high: '高' };
        return texts[priority] || priority;
    },
    
    getStatusText(status) {
        const texts = { 'todo': '待办', 'in-progress': '进行中', 'done': '已完成' };
        return texts[status] || status;
    },
    
    getPriorityOrder(priority) {
        const order = { high: 0, medium: 1, low: 2 };
        return order[priority] !== undefined ? order[priority] : 3;
    },
    
    filterTasksByStatus(tasks, status) {
        return tasks
            .filter(task => task.status === status)
            .sort((a, b) => {
                const priorityDiff = this.getPriorityOrder(a.priority) - this.getPriorityOrder(b.priority);
                
                if (priorityDiff !== 0) return priorityDiff;
                
                if (!a.dueDate) return 1;
                if (!b.dueDate) return -1;
                return new Date(a.dueDate) - new Date(b.dueDate);
            });
    },
    
    getToday() {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return today;
    },
    
    getDayNames() {
        return ['日', '一', '二', '三', '四', '五', '六'];
    }
};

window.Utils = Utils;
