/**
 * 工具函数模块
 * 提供文件处理、格式检测、下载等通用功能
 */

/**
 * 将 ArrayBuffer 转换为 Uint8Array
 * @param {ArrayBuffer} arrayBuffer 
 * @returns {Uint8Array}
 */
export function bufToU8(arrayBuffer) {
    return new Uint8Array(arrayBuffer);
}

/**
 * 将 Uint8Array 转换为 Blob
 * @param {Uint8Array} u8 
 * @param {string} mime 
 * @returns {Blob}
 */
export function u8ToBlob(u8, mime) {
    return new Blob([u8], { type: mime });
}

/**
 * 根据文件名猜测扩展名
 * @param {string} filename 
 * @returns {string}
 */
export function guessExt(filename) {
    const ext = filename.toLowerCase().split('.').pop();
    const validExts = ['ttf', 'otf', 'woff', 'woff2', 'eot'];
    return validExts.includes(ext) ? ext : '';
}

/**
 * 替换文件扩展名
 * @param {string} filename 
 * @param {string} newExt 
 * @returns {string}
 */
export function swapExt(filename, newExt) {
    const lastDotIndex = filename.lastIndexOf('.');
    if (lastDotIndex === -1) {
        return `${filename}.${newExt}`;
    }
    return filename.substring(0, lastDotIndex) + '.' + newExt;
}

/**
 * 根据扩展名获取MIME类型
 * @param {string} ext 
 * @returns {string}
 */
export function mimeByExt(ext) {
    const mimeMap = {
        'ttf': 'font/ttf',
        'otf': 'font/otf',
        'woff': 'font/woff',
        'woff2': 'font/woff2',
        'eot': 'application/vnd.ms-fontobject'
    };
    return mimeMap[ext.toLowerCase()] || 'application/octet-stream';
}

/**
 * 下载Blob文件
 * @param {Blob} blob 
 * @param {string} filename 
 */
export function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

/**
 * 格式化文件大小
 * @param {number} bytes 
 * @returns {string}
 */
export function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * 检测文件格式（通过文件头）
 * @param {Uint8Array} u8 
 * @returns {string}
 */
export function detectFormatByHeader(u8) {
    if (u8.length < 4) return '';
    
    // TTF/OTF: 0x00010000 或 'OTTO'
    if (u8[0] === 0x00 && u8[1] === 0x01 && u8[2] === 0x00 && u8[3] === 0x00) {
        return 'ttf';
    }
    if (u8[0] === 0x4F && u8[1] === 0x54 && u8[2] === 0x54 && u8[3] === 0x4F) {
        return 'otf';
    }
    
    // WOFF: 'wOFF'
    if (u8[0] === 0x77 && u8[1] === 0x4F && u8[2] === 0x46 && u8[3] === 0x46) {
        return 'woff';
    }
    
    // WOFF2: 'wOF2'
    if (u8[0] === 0x77 && u8[1] === 0x4F && u8[2] === 0x46 && u8[3] === 0x32) {
        return 'woff2';
    }
    
    // EOT: 0x504C4348 (LPCH)
    if (u8[0] === 0x50 && u8[1] === 0x4C && u8[2] === 0x43 && u8[3] === 0x48) {
        return 'eot';
    }
    
    return '';
}

/**
 * 生成唯一文件名（避免重名）
 * @param {string} filename 
 * @param {Set<string>} existingNames 
 * @returns {string}
 */
export function generateUniqueFilename(filename, existingNames) {
    if (!existingNames.has(filename)) {
        return filename;
    }
    
    const lastDotIndex = filename.lastIndexOf('.');
    const name = lastDotIndex === -1 ? filename : filename.substring(0, lastDotIndex);
    const ext = lastDotIndex === -1 ? '' : filename.substring(lastDotIndex);
    
    let counter = 1;
    let newFilename;
    do {
        newFilename = `${name}-${counter}${ext}`;
        counter++;
    } while (existingNames.has(newFilename));
    
    return newFilename;
}

/**
 * 验证文件是否为有效的字体文件
 * @param {File} file 
 * @returns {boolean}
 */
export function isValidFontFile(file) {
    const validTypes = [
        'font/ttf',
        'font/otf', 
        'font/woff',
        'font/woff2',
        'application/vnd.ms-fontobject'
    ];
    
    // 检查MIME类型
    if (validTypes.includes(file.type)) {
        return true;
    }
    
    // 检查文件扩展名
    const ext = guessExt(file.name);
    return ext !== '';
}

/**
 * 防抖函数
 * @param {Function} func 
 * @param {number} wait 
 * @returns {Function}
 */
export function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

/**
 * 节流函数
 * @param {Function} func 
 * @param {number} limit 
 * @returns {Function}
 */
export function throttle(func, limit) {
    let inThrottle;
    return function() {
        const args = arguments;
        const context = this;
        if (!inThrottle) {
            func.apply(context, args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

