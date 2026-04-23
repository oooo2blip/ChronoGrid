// ChronoGrid - 全局状态中心

const State = {
    _state: {
        tasks: [],
        currentView: 'kanban',
        zoomLevel: 100,
        currentDate: new Date(),
        editingTaskId: null,
        currentDetailTaskId: null,
        draggedTask: null,
        remindedTasks: {}
    },
    
    _listeners: [],
    _keyListeners: {},
    
    get(key) {
        return this._state[key];
    },
    
    set(key, value) {
        const oldValue = this._state[key];
        this._state[key] = value;
        this._notify(key, value, oldValue);
    },
    
    getState() {
        const stateCopy = { ...this._state };
        stateCopy.tasks = [...this._state.tasks];
        stateCopy.currentDate = new Date(this._state.currentDate);
        stateCopy.remindedTasks = { ...this._state.remindedTasks };
        return stateCopy;
    },
    
    subscribe(callback) {
        this._listeners.push(callback);
        return () => {
            this._listeners = this._listeners.filter(l => l !== callback);
        };
    },
    
    subscribeToKey(key, callback) {
        if (!this._keyListeners[key]) {
            this._keyListeners[key] = [];
        }
        this._keyListeners[key].push(callback);
        return () => {
            if (this._keyListeners[key]) {
                this._keyListeners[key] = this._keyListeners[key].filter(l => l !== callback);
            }
        };
    },
    
    _notify(key, newValue, oldValue) {
        this._listeners.forEach(listener => {
            listener(key, newValue, oldValue);
        });
        
        if (this._keyListeners[key]) {
            this._keyListeners[key].forEach(listener => {
                listener(newValue, oldValue);
            });
        }
    },
    
    getTaskStats() {
        const tasks = this._state.tasks;
        return {
            todo: tasks.filter(t => t.status === 'todo').length,
            inProgress: tasks.filter(t => t.status === 'in-progress').length,
            done: tasks.filter(t => t.status === 'done').length,
            total: tasks.length
        };
    },
    
    getOverdueTasks() {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        return this._state.tasks.filter(task => {
            if (task.status === 'done' || !task.dueDate) return false;
            const dueDate = new Date(task.dueDate);
            dueDate.setHours(0, 0, 0, 0);
            return dueDate < today;
        });
    },
    
    getTasksByPriority(priority) {
        return this._state.tasks.filter(t => t.priority === priority);
    },
    
    exportState() {
        return JSON.stringify(this.getState(), null, 2);
    },
    
    logState() {
        console.log('=== 全局状态中心 ===');
        console.log('当前视图:', this._state.currentView);
        console.log('缩放级别:', this._state.zoomLevel);
        console.log('当前日期:', this._state.currentDate);
        console.log('任务统计:', this.getTaskStats());
        console.log('编辑中任务:', this._state.editingTaskId);
        console.log('详情中任务:', this._state.currentDetailTaskId);
        console.log('拖拽状态:', this._state.draggedTask ? '拖拽中' : '无');
        console.log('已提醒任务数:', Object.keys(this._state.remindedTasks).length);
        console.log('===================');
    }
};

Object.defineProperty(State, 'tasks', {
    get() { return this.get('tasks'); },
    set(value) { this.set('tasks', value); },
    enumerable: true,
    configurable: true
});

Object.defineProperty(State, 'currentView', {
    get() { return this.get('currentView'); },
    set(value) { this.set('currentView', value); },
    enumerable: true,
    configurable: true
});

Object.defineProperty(State, 'zoomLevel', {
    get() { return this.get('zoomLevel'); },
    set(value) { this.set('zoomLevel', value); },
    enumerable: true,
    configurable: true
});

Object.defineProperty(State, 'currentDate', {
    get() { return this.get('currentDate'); },
    set(value) { this.set('currentDate', value); },
    enumerable: true,
    configurable: true
});

Object.defineProperty(State, 'editingTaskId', {
    get() { return this.get('editingTaskId'); },
    set(value) { this.set('editingTaskId', value); },
    enumerable: true,
    configurable: true
});

Object.defineProperty(State, 'currentDetailTaskId', {
    get() { return this.get('currentDetailTaskId'); },
    set(value) { this.set('currentDetailTaskId', value); },
    enumerable: true,
    configurable: true
});

Object.defineProperty(State, 'draggedTask', {
    get() { return this.get('draggedTask'); },
    set(value) { this.set('draggedTask', value); },
    enumerable: true,
    configurable: true
});

Object.defineProperty(State, 'remindedTasks', {
    get() { return this.get('remindedTasks'); },
    set(value) { this.set('remindedTasks', value); },
    enumerable: true,
    configurable: true
});

window.State = State;
