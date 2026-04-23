// ChronoGrid - 数据模型模块

const DataModel = {
    SCHEMA_VERSION: 1,
    
    DEFAULT_TASK_TEMPLATE: {
        id: null,
        title: '',
        description: '',
        priority: 'medium',
        status: 'todo',
        startDate: '',
        dueDate: '',
        tags: [],
        dependencies: [],
        createdAt: null,
        updatedAt: null,
        _schemaVersion: 1
    },
    
    KNOWN_FIELDS: [
        'id', 'title', 'description', 'priority', 'status',
        'startDate', 'dueDate', 'tags', 'dependencies',
        'createdAt', 'updatedAt', '_schemaVersion'
    ],
    
    migrateSingleTask(task) {
        if (!task) return null;
        
        const migratedTask = { ...this.DEFAULT_TASK_TEMPLATE };
        const sourceVersion = task._schemaVersion || 0;
        
        if (sourceVersion < 1) {
            if (task.id !== undefined) migratedTask.id = task.id;
            if (task.title !== undefined) migratedTask.title = task.title;
            if (task.description !== undefined) migratedTask.description = task.description;
            if (task.priority !== undefined) migratedTask.priority = task.priority;
            if (task.status !== undefined) migratedTask.status = task.status;
            if (task.startDate !== undefined) migratedTask.startDate = task.startDate;
            if (task.dueDate !== undefined) migratedTask.dueDate = task.dueDate;
            if (task.tags !== undefined) {
                migratedTask.tags = Array.isArray(task.tags) ? task.tags : [];
            }
            if (task.dependencies !== undefined) {
                migratedTask.dependencies = Array.isArray(task.dependencies) ? task.dependencies : [];
            }
            if (task.createdAt !== undefined) migratedTask.createdAt = task.createdAt;
            if (task.updatedAt !== undefined) migratedTask.updatedAt = task.updatedAt;
        }
        
        migratedTask._schemaVersion = this.SCHEMA_VERSION;
        
        return migratedTask;
    },
    
    stripUnknownFields(task) {
        if (!task) return task;
        
        const strippedTask = {};
        
        for (const field of this.KNOWN_FIELDS) {
            if (task.hasOwnProperty(field)) {
                strippedTask[field] = task[field];
            }
        }
        
        return strippedTask;
    },
    
    validateTask(task) {
        const errors = [];
        
        if (!task || typeof task !== 'object') {
            errors.push('任务必须是一个对象');
            return { valid: false, errors };
        }
        
        if (!task.id || typeof task.id !== 'string') {
            errors.push('任务ID必须是字符串');
        }
        
        if (!task.title || typeof task.title !== 'string' || task.title.trim() === '') {
            errors.push('任务标题不能为空');
        }
        
        if (!['low', 'medium', 'high'].includes(task.priority)) {
            errors.push('优先级必须是 low、medium 或 high');
        }
        
        if (!['todo', 'in-progress', 'done'].includes(task.status)) {
            errors.push('状态必须是 todo、in-progress 或 done');
        }
        
        if (task.tags && !Array.isArray(task.tags)) {
            errors.push('标签必须是数组');
        }
        
        if (task.dependencies && !Array.isArray(task.dependencies)) {
            errors.push('依赖关系必须是数组');
        }
        
        return {
            valid: errors.length === 0,
            errors
        };
    },
    
    migrateAllTasks(tasks) {
        if (!tasks || !Array.isArray(tasks)) {
            return {
                tasks: [],
                migrationReport: {
                    total: 0,
                    migrated: 0,
                    failed: 0,
                    validationErrors: []
                }
            };
        }
        
        const migrationReport = {
            total: tasks.length,
            migrated: 0,
            failed: 0,
            validationErrors: []
        };
        
        const migratedTasks = tasks.map((task, index) => {
            try {
                const strippedTask = this.stripUnknownFields(task);
                const migratedTask = this.migrateSingleTask(strippedTask);
                
                const validation = this.validateTask(migratedTask);
                if (!validation.valid) {
                    migrationReport.validationErrors.push({
                        index,
                        taskId: task.id || 'unknown',
                        errors: validation.errors
                    });
                }
                
                const sourceVersion = task._schemaVersion || 0;
                if (sourceVersion < this.SCHEMA_VERSION) {
                    migrationReport.migrated++;
                }
                
                return migratedTask;
            } catch (error) {
                migrationReport.failed++;
                console.error(`迁移任务 ${index} 失败:`, error);
                return null;
            }
        }).filter(task => task !== null);
        
        return {
            tasks: migratedTasks,
            migrationReport
        };
    },
    
    generateId() {
        return 'task_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    },
    
    createNewTask(taskData) {
        const newTask = {
            ...this.DEFAULT_TASK_TEMPLATE,
            id: this.generateId(),
            createdAt: new Date().toISOString(),
            _schemaVersion: this.SCHEMA_VERSION
        };
        
        if (taskData) {
            Object.keys(taskData).forEach(key => {
                if (this.KNOWN_FIELDS.includes(key) && key !== 'id' && key !== 'createdAt' && key !== '_schemaVersion') {
                    newTask[key] = taskData[key];
                }
            });
        }
        
        return newTask;
    },
    
    updateTask(existingTask, updates) {
        const updatedTask = {
            ...existingTask,
            updatedAt: new Date().toISOString()
        };
        
        Object.keys(updates).forEach(key => {
            if (this.KNOWN_FIELDS.includes(key) && key !== 'id' && key !== 'createdAt' && key !== '_schemaVersion') {
                updatedTask[key] = updates[key];
            }
        });
        
        return updatedTask;
    },
    
    saveTasks(tasks) {
        try {
            const dataToSave = {
                _schemaVersion: this.SCHEMA_VERSION,
                _savedAt: new Date().toISOString(),
                tasks: tasks
            };
            localStorage.setItem('chronogrid_tasks', JSON.stringify(dataToSave));
            return true;
        } catch (e) {
            console.error('保存任务失败:', e);
            return false;
        }
    },
    
    loadTasks() {
        try {
            const saved = localStorage.getItem('chronogrid_tasks');
            if (saved) {
                const parsed = JSON.parse(saved);
                
                if (parsed._schemaVersion && Array.isArray(parsed.tasks)) {
                    const result = this.migrateAllTasks(parsed.tasks);
                    if (result.migrationReport.migrated > 0) {
                        console.log(`已迁移 ${result.migrationReport.migrated} 个任务到新版本 schema`);
                        this.saveTasks(result.tasks);
                    }
                    return {
                        found: true,
                        tasks: result.tasks,
                        migrationReport: result.migrationReport
                    };
                }
                
                if (Array.isArray(parsed)) {
                    const result = this.migrateAllTasks(parsed);
                    console.log(`从旧格式加载并迁移了 ${result.tasks.length} 个任务`);
                    this.saveTasks(result.tasks);
                    return {
                        found: true,
                        tasks: result.tasks,
                        migrationReport: result.migrationReport
                    };
                }
            }
        } catch (e) {
            console.error('加载任务失败:', e);
        }
        
        return {
            found: false,
            tasks: [],
            migrationReport: null
        };
    },
    
    loadSampleData() {
        const today = new Date();
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        const nextWeek = new Date(today);
        nextWeek.setDate(nextWeek.getDate() + 7);
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        
        const formatDate = (date) => {
            const year = date.getFullYear();
            const month = String(date.getMonth() + 1).padStart(2, '0');
            const day = String(date.getDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
        };
        
        const tasks = [
            {
                id: this.generateId(),
                title: '完成项目需求文档',
                description: '编写详细的项目需求文档，包括功能描述、用户故事和技术规格。',
                priority: 'high',
                status: 'done',
                startDate: formatDate(yesterday),
                dueDate: formatDate(today),
                tags: ['文档', '重要'],
                dependencies: [],
                createdAt: new Date().toISOString(),
                _schemaVersion: this.SCHEMA_VERSION
            },
            {
                id: this.generateId(),
                title: '设计数据库模型',
                description: '设计数据库表结构和关系模型，确保数据完整性和性能。',
                priority: 'high',
                status: 'in-progress',
                startDate: formatDate(today),
                dueDate: formatDate(tomorrow),
                tags: ['数据库', '核心功能'],
                dependencies: [],
                createdAt: new Date().toISOString(),
                _schemaVersion: this.SCHEMA_VERSION
            },
            {
                id: this.generateId(),
                title: '实现用户认证功能',
                description: '开发用户登录、注册和密码重置功能，使用 JWT 进行身份验证。',
                priority: 'medium',
                status: 'todo',
                startDate: formatDate(tomorrow),
                dueDate: formatDate(nextWeek),
                tags: ['安全', '用户管理'],
                dependencies: [],
                createdAt: new Date().toISOString(),
                _schemaVersion: this.SCHEMA_VERSION
            },
            {
                id: this.generateId(),
                title: '编写单元测试',
                description: '为核心功能编写单元测试，确保代码质量和功能正确性。',
                priority: 'low',
                status: 'todo',
                startDate: formatDate(tomorrow),
                dueDate: formatDate(nextWeek),
                tags: ['测试', '质量保证'],
                dependencies: [],
                createdAt: new Date().toISOString(),
                _schemaVersion: this.SCHEMA_VERSION
            },
            {
                id: this.generateId(),
                title: '代码审查',
                description: '对已完成的代码进行审查，确保符合编码规范和最佳实践。',
                priority: 'medium',
                status: 'todo',
                startDate: formatDate(nextWeek),
                dueDate: formatDate(new Date(nextWeek.getTime() + 3 * 24 * 60 * 60 * 1000)),
                tags: ['代码质量', '团队协作'],
                dependencies: [],
                createdAt: new Date().toISOString(),
                _schemaVersion: this.SCHEMA_VERSION
            },
            {
                id: this.generateId(),
                title: '过期任务示例',
                description: '这是一个已过期的任务示例。',
                priority: 'high',
                status: 'todo',
                startDate: formatDate(new Date(today.getTime() - 5 * 24 * 60 * 60 * 1000)),
                dueDate: formatDate(new Date(today.getTime() - 2 * 24 * 60 * 60 * 1000)),
                tags: ['示例', '过期'],
                dependencies: [],
                createdAt: new Date().toISOString(),
                _schemaVersion: this.SCHEMA_VERSION
            }
        ];
        
        tasks[3].dependencies = [tasks[2].id];
        tasks[4].dependencies = [tasks[1].id, tasks[2].id];
        
        return tasks;
    },
    
    canStartTask(task, allTasks) {
        if (!task.dependencies || task.dependencies.length === 0) {
            return true;
        }
        
        return task.dependencies.every(depId => {
            const depTask = allTasks.find(t => t.id === depId);
            return depTask && depTask.status === 'done';
        });
    },
    
    findTaskById(tasks, taskId) {
        return tasks.find(t => t.id === taskId);
    },
    
    deleteTaskById(tasks, taskId) {
        const newTasks = tasks.filter(t => t.id !== taskId);
        
        newTasks.forEach(task => {
            if (task.dependencies) {
                task.dependencies = task.dependencies.filter(depId => depId !== taskId);
            }
        });
        
        return newTasks;
    }
};

window.DataModel = DataModel;
