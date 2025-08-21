/**
 * 字体转换 Web Worker
 * 用于后台批量转换处理，避免阻塞主线程
 */

// 导入转换函数（在 Worker 中需要特殊处理）
// 注意：Worker 中无法直接使用 import，需要将转换逻辑复制到这里
// 或者使用 importScripts 加载

/**
 * 简化的转换函数（用于 Worker）
 * 这里需要包含核心的转换逻辑
 */

// 工具函数
function bufToU8(arrayBuffer) {
    return new Uint8Array(arrayBuffer);
}

function detectFormatByHeader(u8) {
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
 * 转换字体格式（Worker 版本）
 * @param {Uint8Array} u8 - 源字体数据
 * @param {string} srcExt - 源格式
 * @param {string} dstExt - 目标格式
 * @returns {Uint8Array} 转换后的字体数据
 */
function convertFont(u8, srcExt, dstExt) {
    // 这里应该包含完整的转换逻辑
    // 由于 Worker 环境的限制，这里提供一个简化的实现
    
    const src = srcExt.toLowerCase();
    const dst = dstExt.toLowerCase();
    
    // 如果源格式和目标格式相同，直接返回
    if (src === dst) {
        return u8;
    }
    
    // 注意：在 Worker 中，我们需要确保所有依赖的库都可用
    // 这里假设 FontEditor 和 WOFF2 库已经通过 importScripts 加载
    
    try {
        // 这里应该调用实际的转换函数
        // 由于 Worker 环境的复杂性，建议在主线程中处理转换
        // 这个 Worker 主要用于任务调度和进度报告
        
        throw new Error('Worker 中的转换功能暂未实现，请使用主线程转换');
        
    } catch (error) {
        throw new Error(`转换失败: ${error.message}`);
    }
}

/**
 * 处理主线程消息
 */
self.addEventListener('message', function(event) {
    const { type, data } = event.data;
    
    switch (type) {
        case 'convert':
            handleConvert(data);
            break;
        case 'batchConvert':
            handleBatchConvert(data);
            break;
        default:
            self.postMessage({
                type: 'error',
                error: '未知的消息类型'
            });
    }
});

/**
 * 处理单个文件转换
 * @param {Object} data - 转换数据
 */
function handleConvert(data) {
    const { id, fontData, srcExt, dstExt } = data;
    
    try {
        const u8 = bufToU8(fontData);
        const result = convertFont(u8, srcExt, dstExt);
        
        self.postMessage({
            type: 'convertResult',
            id: id,
            success: true,
            data: result
        });
        
    } catch (error) {
        self.postMessage({
            type: 'convertResult',
            id: id,
            success: false,
            error: error.message
        });
    }
}

/**
 * 处理批量转换
 * @param {Object} data - 批量转换数据
 */
function handleBatchConvert(data) {
    const { files, targetExt } = data;
    const results = [];
    
    for (let i = 0; i < files.length; i++) {
        const file = files[i];
        
        try {
            // 报告进度
            self.postMessage({
                type: 'progress',
                current: i,
                total: files.length,
                fileName: file.name
            });
            
            const u8 = bufToU8(file.data);
            const result = convertFont(u8, file.ext, targetExt);
            
            results.push({
                name: file.name,
                originalExt: file.ext,
                targetExt: targetExt,
                data: result,
                success: true,
                error: null
            });
            
        } catch (error) {
            results.push({
                name: file.name,
                originalExt: file.ext,
                targetExt: targetExt,
                data: null,
                success: false,
                error: error.message
            });
        }
    }
    
    // 发送完成消息
    self.postMessage({
        type: 'batchComplete',
        results: results
    });
}

/**
 * 错误处理
 */
self.addEventListener('error', function(event) {
    self.postMessage({
        type: 'error',
        error: event.error.message
    });
});

/**
 * 未捕获的 Promise 拒绝处理
 */
self.addEventListener('unhandledrejection', function(event) {
    self.postMessage({
        type: 'error',
        error: event.reason
    });
});

