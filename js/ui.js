/**
 * UI 辅助函数
 * 处理进度条、Toast提示和DOM操作
 */

import { formatFileSize, generateUniqueFilename, swapExt } from './engines/utils.js';
import { mimeByExt } from './engines/utils.js';
import { downloadBlob } from './engines/utils.js';

/**
 * Toast 提示管理器
 */
class ToastManager {
    constructor() {
        this.toast = document.getElementById('toast');
        this.timeout = null;
    }
    
    /**
     * 显示 Toast 提示
     * @param {string} message - 提示消息
     * @param {string} type - 提示类型 (success, error, info)
     * @param {number} duration - 显示时长（毫秒）
     */
    show(message, type = 'info', duration = 3000) {
        // 清除之前的提示
        this.hide();
        
        // 设置内容和样式
        this.toast.textContent = message;
        this.toast.className = `toast ${type}`;
        
        // 显示提示
        setTimeout(() => {
            this.toast.classList.add('show');
        }, 10);
        
        // 自动隐藏
        this.timeout = setTimeout(() => {
            this.hide();
        }, duration);
    }
    
    /**
     * 隐藏 Toast 提示
     */
    hide() {
        if (this.timeout) {
            clearTimeout(this.timeout);
            this.timeout = null;
        }
        this.toast.classList.remove('show');
    }
    
    success(message, duration = 3000) {
        this.show(message, 'success', duration);
    }
    
    error(message, duration = 5000) {
        this.show(message, 'error', duration);
    }
    
    info(message, duration = 3000) {
        this.show(message, 'info', duration);
    }
}

/**
 * 进度条管理器
 */
class ProgressManager {
    constructor() {
        this.progressBar = document.getElementById('overallProgress');
        this.progressFill = document.getElementById('progressFill');
        this.progressText = document.getElementById('progressText');
    }
    
    /**
     * 显示进度条
     */
    show() {
        this.progressBar.style.display = 'block';
    }
    
    /**
     * 隐藏进度条
     */
    hide() {
        this.progressBar.style.display = 'none';
    }
    
    /**
     * 更新进度
     * @param {number} current - 当前进度
     * @param {number} total - 总数量
     */
    update(current, total) {
        const percentage = total > 0 ? (current / total) * 100 : 0;
        this.progressFill.style.width = `${percentage}%`;
        this.progressText.textContent = `${current} / ${total}`;
    }
    
    /**
     * 重置进度
     */
    reset() {
        this.update(0, 0);
    }
}

/**
 * 文件列表管理器
 */
class FileListManager {
    constructor() {
        this.fileList = document.getElementById('fileList');
        this.files = new Map(); // 存储文件信息
    }
    
    /**
     * 添加文件到列表
     * @param {File} file - 文件对象
     * @param {string} ext - 文件扩展名
     * @returns {string} 文件ID
     */
    addFile(file, ext) {
        const fileId = this.generateFileId();
        
        const fileInfo = {
            id: fileId,
            name: file.name,
            size: file.size,
            ext: ext,
            status: 'pending',
            data: null,
            error: null
        };
        
        this.files.set(fileId, fileInfo);
        this.renderFileItem(fileInfo);
        
        return fileId;
    }
    
    /**
     * 更新文件状态
     * @param {string} fileId - 文件ID
     * @param {string} status - 状态 (pending, processing, success, error)
     * @param {string} error - 错误信息（可选）
     * @param {Uint8Array} data - 转换后的数据（可选）
     */
    updateFileStatus(fileId, status, error = null, data = null) {
        const fileInfo = this.files.get(fileId);
        if (!fileInfo) return;
        
        fileInfo.status = status;
        fileInfo.error = error;
        fileInfo.data = data;
        
        this.updateFileItem(fileInfo);
    }
    
    /**
     * 渲染文件项
     * @param {Object} fileInfo - 文件信息
     */
    renderFileItem(fileInfo) {
        const li = document.createElement('li');
        li.className = `file-item ${fileInfo.status}`;
        li.dataset.fileId = fileInfo.id;
        
        li.innerHTML = `
            <div class="file-info">
                <div class="file-name">${fileInfo.name}</div>
                <div class="file-details">
                    ${formatFileSize(fileInfo.size)} • ${fileInfo.ext.toUpperCase()}
                </div>
            </div>
            <div class="file-status">
                <div class="status-icon ${fileInfo.status}"></div>
                <span class="status-text">${this.getStatusText(fileInfo.status)}</span>
            </div>
            <div class="file-actions">
                ${this.getActionButtons(fileInfo)}
            </div>
        `;
        
        this.fileList.appendChild(li);
    }
    
    /**
     * 更新文件项
     * @param {Object} fileInfo - 文件信息
     */
    updateFileItem(fileInfo) {
        const li = this.fileList.querySelector(`[data-file-id="${fileInfo.id}"]`);
        if (!li) return;
        
        // 更新类名
        li.className = `file-item ${fileInfo.status}`;
        
        // 更新状态文本
        const statusText = li.querySelector('.status-text');
        if (statusText) {
            statusText.textContent = this.getStatusText(fileInfo.status);
        }
        
        // 更新操作按钮
        const actions = li.querySelector('.file-actions');
        if (actions) {
            actions.innerHTML = this.getActionButtons(fileInfo);
        }
        
        // 绑定下载事件
        this.bindDownloadEvents(li, fileInfo);
    }
    
    /**
     * 获取状态文本
     * @param {string} status - 状态
     * @returns {string} 状态文本
     */
    getStatusText(status) {
        const statusMap = {
            'pending': '等待转换',
            'processing': '转换中...',
            'success': '转换成功',
            'error': '转换失败'
        };
        return statusMap[status] || status;
    }
    
    /**
     * 获取操作按钮HTML
     * @param {Object} fileInfo - 文件信息
     * @returns {string} 按钮HTML
     */
    getActionButtons(fileInfo) {
        if (fileInfo.status === 'success') {
            return `<button class="btn btn-small btn-primary download-btn">下载</button>`;
        } else if (fileInfo.status === 'error') {
            return `<button class="btn btn-small btn-outline retry-btn">重试</button>`;
        }
        return '';
    }
    
    /**
     * 绑定下载事件
     * @param {HTMLElement} li - 列表项元素
     * @param {Object} fileInfo - 文件信息
     */
    bindDownloadEvents(li, fileInfo) {
        const downloadBtn = li.querySelector('.download-btn');
        if (downloadBtn && fileInfo.data) {
            downloadBtn.onclick = () => {
                const targetExt = document.getElementById('targetFormat').value;
                const newFilename = swapExt(fileInfo.name, targetExt);
                const mime = mimeByExt(targetExt);
                const blob = new Blob([fileInfo.data], { type: mime });
                downloadBlob(blob, newFilename);
            };
        }
        
        const retryBtn = li.querySelector('.retry-btn');
        if (retryBtn) {
            retryBtn.onclick = () => {
                // 触发重试事件
                const event = new CustomEvent('retryFile', {
                    detail: { fileId: fileInfo.id }
                });
                document.dispatchEvent(event);
            };
        }
    }
    
    /**
     * 生成文件ID
     * @returns {string} 文件ID
     */
    generateFileId() {
        return 'file_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }
    
    /**
     * 清空文件列表
     */
    clear() {
        this.files.clear();
        this.fileList.innerHTML = '';
    }
    
    /**
     * 获取所有成功的文件
     * @returns {Array} 成功文件列表
     */
    getSuccessfulFiles() {
        return Array.from(this.files.values()).filter(file => file.status === 'success');
    }
    
    /**
     * 获取文件数量
     * @returns {number} 文件数量
     */
    getFileCount() {
        return this.files.size;
    }
}

/**
 * CSS 生成器
 */
class CSSGenerator {
    constructor() {
        this.cssOutput = document.getElementById('cssOutput');
        this.fontFamilyInput = document.getElementById('fontFamily');
    }
    
    /**
     * 生成 @font-face CSS
     * @param {string} fontFamily - 字体名称
     * @param {string} targetExt - 目标格式
     * @param {string} filename - 文件名
     * @returns {string} CSS 代码
     */
    generateCSS(fontFamily, targetExt, filename) {
        const baseName = filename.replace(/\.[^/.]+$/, '');
        
        let css = `@font-face {\n`;
        css += `  font-family: '${fontFamily}';\n`;
        
        if (targetExt === 'eot') {
            // EOT 格式需要特殊处理
            css += `  src: url('${baseName}.eot'); /* IE9 Compat Modes */\n`;
            css += `  src: url('${baseName}.eot?#iefix') format('embedded-opentype'),\n`;
        } else {
            css += `  src: `;
        }
        
        // 根据目标格式生成 src
        switch (targetExt) {
            case 'woff2':
                css += `url('${baseName}.woff2') format('woff2')`;
                break;
            case 'woff':
                css += `url('${baseName}.woff') format('woff')`;
                break;
            case 'ttf':
                css += `url('${baseName}.ttf') format('truetype')`;
                break;
            case 'otf':
                css += `url('${baseName}.otf') format('opentype')`;
                break;
            case 'eot':
                // EOT 已经在上面处理了，这里添加其他格式作为回退
                css += `       url('${baseName}.woff2') format('woff2'),\n`;
                css += `       url('${baseName}.woff') format('woff'),\n`;
                css += `       url('${baseName}.ttf') format('truetype'),\n`;
                css += `       url('${baseName}.otf') format('opentype')`;
                break;
        }
        
        css += `;\n`;
        css += `  font-weight: normal;\n`;
        css += `  font-style: normal;\n`;
        css += `  font-display: swap;\n`;
        css += `}`;
        
        return css;
    }
    
    /**
     * 生成多格式回退的 CSS
     * @param {string} fontFamily - 字体名称
     * @param {Array} formats - 格式列表
     * @param {string} baseName - 基础文件名
     * @returns {string} CSS 代码
     */
    generateMultiFormatCSS(fontFamily, formats, baseName) {
        let css = `@font-face {\n`;
        css += `  font-family: '${fontFamily}';\n`;
        css += `  src: `;
        
        const srcParts = [];
        
        // 按优先级排序：woff2 > woff > ttf > otf > eot
        const priorityOrder = ['woff2', 'woff', 'ttf', 'otf', 'eot'];
        
        for (const format of priorityOrder) {
            if (formats.includes(format)) {
                const formatMap = {
                    'woff2': 'woff2',
                    'woff': 'woff',
                    'ttf': 'truetype',
                    'otf': 'opentype',
                    'eot': 'embedded-opentype'
                };
                
                if (format === 'eot') {
                    srcParts.push(`url('${baseName}.eot')`);
                    srcParts.push(`url('${baseName}.eot?#iefix') format('${formatMap[format]}')`);
                } else {
                    srcParts.push(`url('${baseName}.${format}') format('${formatMap[format]}')`);
                }
            }
        }
        
        css += srcParts.join(',\n       ');
        css += `;\n`;
        css += `  font-weight: normal;\n`;
        css += `  font-style: normal;\n`;
        css += `  font-display: swap;\n`;
        css += `}`;
        
        return css;
    }
    
    /**
     * 设置 CSS 输出
     * @param {string} css - CSS 代码
     */
    setCSS(css) {
        this.cssOutput.value = css;
    }
    
    /**
     * 复制 CSS 到剪贴板
     */
    async copyCSS() {
        try {
            await navigator.clipboard.writeText(this.cssOutput.value);
            return true;
        } catch (error) {
            console.error('复制失败:', error);
            return false;
        }
    }
}

// 创建全局实例
export const toast = new ToastManager();
export const progress = new ProgressManager();
export const fileList = new FileListManager();
export const cssGenerator = new CSSGenerator();

