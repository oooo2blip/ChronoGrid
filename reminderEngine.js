// ChronoGrid - 提醒引擎模块

const ReminderEngine = {
    start() {
        this.check();
        
        setInterval(() => this.check(), 60 * 1000);
        
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) {
                this.check();
            }
        });
    },
    
    check() {
        const today = Utils.getToday();
        const todayStr = Utils.formatDate(today);
        
        State.tasks.forEach(task => {
            if (task.status === 'done' || !task.dueDate) return;
            
            const dueDate = new Date(task.dueDate);
            dueDate.setHours(0, 0, 0, 0);
            
            const daysUntilDue = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));
            
            let reminderType = null;
            let reminderMessage = '';
            let reminderPriority = 0;
            
            if (daysUntilDue < 0) {
                reminderType = 'overdue';
                reminderMessage = '任务已过期！';
                reminderPriority = task.priority === 'high' ? 3 : (task.priority === 'medium' ? 2 : 1);
            } else if (daysUntilDue === 0) {
                reminderType = 'today';
                reminderMessage = '任务今天截止！';
                reminderPriority = task.priority === 'high' ? 3 : (task.priority === 'medium' ? 2 : 1);
            } else if (daysUntilDue === 1) {
                if (task.priority === 'high' || task.priority === 'medium') {
                    reminderType = 'tomorrow';
                    reminderMessage = '任务明天截止';
                    reminderPriority = task.priority === 'high' ? 2 : 1;
                }
            } else if (daysUntilDue === 3 && task.priority === 'high') {
                reminderType = 'three_days';
                reminderMessage = '任务将在3天后截止';
                reminderPriority = 1;
            }
            
            if (reminderType && this.shouldSendReminder(task.id, reminderType, todayStr, reminderPriority)) {
                this.showReminder(task, reminderType, reminderMessage, reminderPriority);
                this.recordReminder(task.id, reminderType, todayStr);
            }
        });
    },
    
    shouldSendReminder(taskId, reminderType, todayStr, priority) {
        const key = `${taskId}_${reminderType}`;
        
        if (!State.remindedTasks[key]) {
            return true;
        }
        
        const lastReminder = State.remindedTasks[key];
        
        if (reminderType === 'overdue') {
            if (priority >= 3) {
                const lastTime = new Date(lastReminder.timestamp);
                const now = new Date();
                return (now - lastTime) > (60 * 60 * 1000);
            } else if (priority >= 2) {
                return lastReminder.date !== todayStr;
            } else {
                const lastDate = new Date(lastReminder.date);
                const today = new Date(todayStr);
                const daysDiff = Math.floor((today - lastDate) / (1000 * 60 * 60 * 24));
                return daysDiff >= 2;
            }
        } else {
            return lastReminder.date !== todayStr;
        }
    },
    
    recordReminder(taskId, reminderType, todayStr) {
        const key = `${taskId}_${reminderType}`;
        State.remindedTasks[key] = {
            date: todayStr,
            timestamp: new Date().toISOString()
        };
        
        Utils.saveRemindedTasks(State.remindedTasks);
    },
    
    showReminder(task, type, message, priority) {
        console.log(`提醒 [${type} (优先级${priority})]: ${task.title}`);
        
        let icon = '🔔';
        let title = '任务提醒';
        
        if (type === 'overdue') {
            icon = '⚠️';
            title = '任务过期';
        } else if (type === 'today') {
            icon = '⏰';
            title = '今日任务';
        } else if (type === 'tomorrow') {
            icon = '📅';
            title = '明日提醒';
        }
        
        let fullMessage = message;
        if (task.dueDate) {
            const dueDate = new Date(task.dueDate);
            const formattedDate = dueDate.toLocaleDateString('zh-CN', { 
                month: 'short', 
                day: 'numeric' 
            });
            fullMessage = `${task.title} - ${message}（${formattedDate}）`;
        }
        
        NotificationSystem.showWithIcon(title, fullMessage, icon, priority);
        
        try {
            if ('Notification' in window && Notification.permission === 'granted') {
                new Notification(title, {
                    body: fullMessage,
                    icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">' + icon + '</text></svg>'
                });
            }
        } catch (e) {
            console.error('浏览器通知失败:', e);
        }
    },
    
    clearTaskReminders(taskId) {
        const keysToRemove = [];
        for (const key in State.remindedTasks) {
            if (key.startsWith(`${taskId}_`)) {
                keysToRemove.push(key);
            }
        }
        
        keysToRemove.forEach(key => {
            delete State.remindedTasks[key];
        });
        
        Utils.saveRemindedTasks(State.remindedTasks);
    }
};

window.ReminderEngine = ReminderEngine;
