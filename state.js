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
    
    get(key) {
        return this._state[key];
    },
    
    set(key, value) {
        const oldValue = this._state[key];
        this._state[key] = value;
        this._notify(key, value, oldValue);
    },
    
    getState() {
        return { ...this._state };
    },
    
    subscribe(callback) {
        this._listeners.push(callback);
        return () => {
            this._listeners = this._listeners.filter(l => l !== callback);
        };
    },
    
    _notify(key, newValue, oldValue) {
        this._listeners.forEach(listener => {
            listener(key, newValue, oldValue);
        });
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
