/**
 * 统一转换适配器
 * 整合所有字体格式转换功能
 */

import { bufToU8, detectFormatByHeader, guessExt } from './engines/utils.js';
import { parseToTTFObject, exportFromTTFObject, convertFont } from './engines/fe-adapter.js';
import { decodeWoff2ToTTF, encodeWoff2FromTTF, autoInitWoff2 } from './engines/woff2-adapter.js';

// 初始化状态
let woff2Initialized = false;

/**
 * 初始化转换器
 * @returns {Promise<void>}
 */
export async function initConverter() {
    try {
        // 初始化 WOFF2 支持
        woff2Initialized = await autoInitWoff2();
        console.log('字体转换器初始化完成');
    } catch (error) {
        console.warn('转换器初始化警告:', error);
    }
}

/**
 * 检测文件格式
 * @param {string|Uint8Array} input - 文件名或文件数据
 * @returns {string} 格式扩展名
 */
export function detectExt(input) {
    if (typeof input === 'string') {
        // 从文件名检测
        return guessExt(input);
    } else if (input instanceof Uint8Array) {
        // 从文件头检测
        return detectFormatByHeader(input);
    }
    return '';
}

/**
 * 将任意格式转换为TTF二进制数据
 * @param {Uint8Array} u8 - 源字体数据
 * @param {string} ext - 源格式扩展名
 * @returns {Uint8Array} TTF二进制数据
 */
export function toTTFBinary(u8, ext) {
    const format = ext.toLowerCase();
    
    if (format === 'woff2') {
        // WOFF2 需要特殊处理
        if (!woff2Initialized) {
            throw new Error('WOFF2 解码器未初始化，无法处理 WOFF2 文件');
        }
        return decodeWoff2ToTTF(u8);
    } else {
        // 其他格式通过 fonteditor-core 处理
        const ttfObj = parseToTTFObject(u8, format);
        return exportFromTTFObject(ttfObj, 'ttf');
    }
}

/**
 * 转换字体格式
 * @param {Uint8Array} u8 - 源字体数据
 * @param {string} srcExt - 源格式
 * @param {string} dstExt - 目标格式
 * @returns {Uint8Array} 转换后的字体数据
 */
export function convert(u8, srcExt, dstExt) {
    const src = srcExt.toLowerCase();
    const dst = dstExt.toLowerCase();
    
    // 如果源格式和目标格式相同，直接返回
    if (src === dst) {
        return u8;
    }
    
    try {
        // 特殊处理 WOFF2 编码
        if (dst === 'woff2') {
            // 先转换为 TTF 二进制
            const ttfBinary = toTTFBinary(u8, src);
            // 再编码为 WOFF2
            if (!woff2Initialized) {
                throw new Error('WOFF2 编码器未初始化，无法生成 WOFF2 文件');
            }
            return encodeWoff2FromTTF(ttfBinary);
        }
        
        // 特殊处理 WOFF2 解码
        if (src === 'woff2') {
            if (!woff2Initialized) {
                throw new Error('WOFF2 解码器未初始化，无法处理 WOFF2 文件');
            }
            // 先解码为 TTF 二进制
            const ttfBinary = decodeWoff2ToTTF(u8);
            // 再转换为目标格式
            if (dst === 'ttf') {
                return ttfBinary;
            } else {
                const ttfObj = parseToTTFObject(ttfBinary, 'ttf');
                return exportFromTTFObject(ttfObj, dst);
            }
        }
        
        // 其他格式通过 fonteditor-core 处理
        return convertFont(u8, src, dst);
        
    } catch (error) {
        // 提供更友好的错误信息
        if (error.message.includes('CFF2')) {
            throw new Error('该字体包含不受支持的 CFF2 表，请尝试其他格式');
        }
        if (error.message.includes('variable')) {
            throw new Error('该字体为可变字体，当前版本不支持此格式');
        }
        if (error.message.includes('WOFF2')) {
            throw new Error('WOFF2 处理失败，请检查文件格式或尝试其他格式');
        }
        
        throw new Error(`转换失败: ${error.message}`);
    }
}

/**
 * 批量转换字体文件
 * @param {Array} files - 文件列表，每个文件包含 {name, data, ext}
 * @param {string} targetExt - 目标格式
 * @param {Function} progressCallback - 进度回调函数
 * @returns {Promise<Array>} 转换结果列表
 */
export async function batchConvert(files, targetExt, progressCallback = null) {
    const results = [];
    const total = files.length;
    
    for (let i = 0; i < total; i++) {
        const file = files[i];
        
        try {
            // 调用进度回调
            if (progressCallback) {
                progressCallback(i, total, file.name, 'processing');
            }
            
            // 执行转换
            const convertedData = convert(file.data, file.ext, targetExt);
            
            results.push({
                name: file.name,
                originalExt: file.ext,
                targetExt: targetExt,
                data: convertedData,
                success: true,
                error: null
            });
            
            // 调用进度回调
            if (progressCallback) {
                progressCallback(i + 1, total, file.name, 'success');
            }
            
        } catch (error) {
            results.push({
                name: file.name,
                originalExt: file.ext,
                targetExt: targetExt,
                data: null,
                success: false,
                error: error.message
            });
            
            // 调用进度回调
            if (progressCallback) {
                progressCallback(i + 1, total, file.name, 'error', error.message);
            }
        }
    }
    
    return results;
}

/**
 * 验证转换是否支持
 * @param {string} srcExt - 源格式
 * @param {string} dstExt - 目标格式
 * @returns {boolean}
 */
export function isConversionSupported(srcExt, dstExt) {
    const src = srcExt.toLowerCase();
    const dst = dstExt.toLowerCase();
    
    // 相同格式
    if (src === dst) return true;
    
    // 支持的格式列表
    const supportedFormats = ['ttf', 'otf', 'woff', 'woff2', 'eot'];
    
    if (!supportedFormats.includes(src) || !supportedFormats.includes(dst)) {
        return false;
    }
    
    // WOFF2 特殊检查
    if ((src === 'woff2' || dst === 'woff2') && !woff2Initialized) {
        return false;
    }
    
    return true;
}

/**
 * 获取支持的转换格式
 * @param {string} srcExt - 源格式
 * @returns {Array} 支持的目标格式列表
 */
export function getSupportedTargetFormats(srcExt) {
    const src = srcExt.toLowerCase();
    const allFormats = ['ttf', 'otf', 'woff', 'woff2', 'eot'];
    
    return allFormats.filter(format => {
        if (format === src) return false;
        return isConversionSupported(src, format);
    });
}

/**
 * 获取转换器状态信息
 * @returns {Object} 状态信息
 */
export function getConverterStatus() {
    return {
        woff2Initialized,
        fontEditorAvailable: typeof FontEditor !== 'undefined',
        webAssemblySupported: typeof WebAssembly !== 'undefined'
    };
}

