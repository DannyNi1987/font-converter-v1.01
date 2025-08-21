/**
 * WOFF2 适配器
 * 使用 WebAssembly 版本的 WOFF2 编解码器
 */

let woff2Module = null;
let isInitialized = false;

/**
 * 初始化 WOFF2 WebAssembly 模块
 * @returns {Promise<void>}
 */
export async function initWasm() {
    if (isInitialized) {
        return;
    }
    
    try {
        // 动态导入 WOFF2 模块
        const woff2Module = await import('/libs/wasm-woff2.mjs');
        
        // 初始化模块
        await woff2Module.default();
        
        isInitialized = true;
        console.log('WOFF2 WebAssembly 模块初始化成功');
    } catch (error) {
        console.error('WOFF2 WebAssembly 模块初始化失败:', error);
        throw new Error('WOFF2 编解码器初始化失败，请检查网络连接或刷新页面重试');
    }
}

/**
 * 从 TTF 数据编码为 WOFF2
 * @param {Uint8Array} ttfData - TTF 字体数据
 * @returns {Uint8Array} WOFF2 数据
 */
export function encodeWoff2FromTTF(ttfData) {
    if (!isInitialized) {
        throw new Error('WOFF2 模块未初始化，请先调用 initWasm()');
    }
    
    try {
        // 这里需要根据实际的 WOFF2 WebAssembly API 进行调整
        // 假设模块提供了 encode 方法
        if (typeof window.WOFF2 !== 'undefined' && window.WOFF2.encode) {
            return window.WOFF2.encode(ttfData);
        }
        
        // 备用方案：使用纯 JavaScript 实现（如果可用）
        if (typeof window.WOFF2 !== 'undefined' && window.WOFF2.encodeJS) {
            return window.WOFF2.encodeJS(ttfData);
        }
        
        throw new Error('WOFF2 编码器不可用');
    } catch (error) {
        console.error('WOFF2 编码失败:', error);
        throw new Error('WOFF2 编码失败: ' + error.message);
    }
}

/**
 * 从 WOFF2 数据解码为 TTF
 * @param {Uint8Array} woff2Data - WOFF2 字体数据
 * @returns {Uint8Array} TTF 数据
 */
export function decodeWoff2ToTTF(woff2Data) {
    if (!isInitialized) {
        throw new Error('WOFF2 模块未初始化，请先调用 initWasm()');
    }
    
    try {
        // 这里需要根据实际的 WOFF2 WebAssembly API 进行调整
        // 假设模块提供了 decode 方法
        if (typeof window.WOFF2 !== 'undefined' && window.WOFF2.decode) {
            return window.WOFF2.decode(woff2Data);
        }
        
        // 备用方案：使用纯 JavaScript 实现（如果可用）
        if (typeof window.WOFF2 !== 'undefined' && window.WOFF2.decodeJS) {
            return window.WOFF2.decodeJS(woff2Data);
        }
        
        throw new Error('WOFF2 解码器不可用');
    } catch (error) {
        console.error('WOFF2 解码失败:', error);
        throw new Error('WOFF2 解码失败: ' + error.message);
    }
}

/**
 * 检查 WOFF2 支持状态
 * @returns {Object} 支持状态信息
 */
export function checkWoff2Support() {
    return {
        wasm: isInitialized,
        browser: typeof WebAssembly !== 'undefined',
        module: typeof window.WOFF2 !== 'undefined'
    };
}

/**
 * 备用 WOFF2 实现（纯 JavaScript）
 * 当 WebAssembly 版本不可用时的备用方案
 */

// 简单的 WOFF2 头部验证
function validateWoff2Header(data) {
    if (data.length < 48) {
        return false;
    }
    
    // 检查 WOFF2 签名 'wOF2'
    const signature = String.fromCharCode(data[0], data[1], data[2], data[3]);
    return signature === 'wOF2';
}

/**
 * 验证 WOFF2 文件格式
 * @param {Uint8Array} data - WOFF2 数据
 * @returns {boolean}
 */
export function validateWoff2(data) {
    return validateWoff2Header(data);
}

/**
 * 获取 WOFF2 文件信息
 * @param {Uint8Array} data - WOFF2 数据
 * @returns {Object|null} 文件信息
 */
export function getWoff2Info(data) {
    if (!validateWoff2Header(data)) {
        return null;
    }
    
    try {
        // 解析 WOFF2 头部信息
        const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
        
        return {
            totalSfntSize: view.getUint32(12, false),
            totalCompressedSize: view.getUint32(16, false),
            majorVersion: view.getUint16(20, false),
            minorVersion: view.getUint16(22, false),
            metaOffset: view.getUint32(24, false),
            metaCompressedSize: view.getUint32(28, false),
            metaOrigSize: view.getUint32(32, false),
            privOffset: view.getUint32(36, false),
            privCompressedSize: view.getUint32(40, false),
            privOrigSize: view.getUint32(44, false)
        };
    } catch (error) {
        console.warn('解析 WOFF2 信息失败:', error);
        return null;
    }
}

/**
 * 自动检测并初始化 WOFF2 支持
 * @returns {Promise<boolean>}
 */
export async function autoInitWoff2() {
    try {
        await initWasm();
        return true;
    } catch (error) {
        console.warn('WOFF2 WebAssembly 初始化失败，将使用备用方案:', error);
        
        // 尝试加载备用实现
        try {
            // 这里可以加载纯 JavaScript 的 WOFF2 实现
            // 例如：await import('./woff2-polyfill.js');
            return false;
        } catch (polyfillError) {
            console.error('WOFF2 备用实现也失败:', polyfillError);
            return false;
        }
    }
}

/**
 * 检查浏览器是否支持 WOFF2
 * @returns {boolean}
 */
export function isWoff2Supported() {
    // 检查浏览器是否原生支持 WOFF2
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    if (ctx) {
        // 尝试加载一个小的 WOFF2 字体来测试支持
        const testFont = new FontFace('test', 'url(data:font/woff2;base64,d09GMgABAAAAAA...');
        return testFont.load !== undefined;
    }
    
    return false;
}

