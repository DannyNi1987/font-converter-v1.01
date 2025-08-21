/**
 * FontEditor Core 适配器
 * 封装字体格式的解析和导出功能
 */

// 检查 fonteditor-core 是否已加载
if (typeof FontEditor === 'undefined') {
    throw new Error('FontEditor Core 库未加载，请确保 fonteditor-core.min.js 已正确引入');
}

/**
 * 解析字体文件为TTF对象
 * @param {Uint8Array} u8 - 字体文件数据
 * @param {string} ext - 文件扩展名
 * @returns {Object} TTF对象
 */
export function parseToTTFObject(u8, ext) {
    try {
        let fontObject;
        
        switch (ext.toLowerCase()) {
            case 'ttf':
                fontObject = FontEditor.readTTF(u8);
                break;
            case 'otf':
                fontObject = FontEditor.readOTF(u8);
                break;
            case 'woff':
                fontObject = FontEditor.readWOFF(u8);
                break;
            case 'eot':
                fontObject = FontEditor.readEOT(u8);
                break;
            default:
                throw new Error(`不支持的字体格式: ${ext}`);
        }
        
        return fontObject;
    } catch (error) {
        // 处理特定的错误情况
        if (error.message.includes('CFF2')) {
            throw new Error('该字体包含不受支持的 CFF2 表，当前版本不支持此格式');
        }
        if (error.message.includes('variable')) {
            throw new Error('该字体为可变字体，当前版本不支持此格式');
        }
        if (error.message.includes('corrupt') || error.message.includes('invalid')) {
            throw new Error('字体文件可能已损坏或格式无效');
        }
        
        throw new Error(`解析字体文件失败: ${error.message}`);
    }
}

/**
 * 从TTF对象导出为指定格式
 * @param {Object} ttfObj - TTF对象
 * @param {string} targetExt - 目标格式扩展名
 * @returns {Uint8Array} 导出的字体数据
 */
export function exportFromTTFObject(ttfObj, targetExt) {
    try {
        let result;
        
        switch (targetExt.toLowerCase()) {
            case 'ttf':
                result = FontEditor.writeTTF(ttfObj);
                break;
            case 'otf':
                result = FontEditor.writeOTF(ttfObj);
                break;
            case 'woff':
                result = FontEditor.writeWOFF(ttfObj);
                break;
            case 'eot':
                result = FontEditor.writeEOT(ttfObj);
                break;
            default:
                throw new Error(`不支持的导出格式: ${targetExt}`);
        }
        
        return result;
    } catch (error) {
        // 处理特定的导出错误
        if (error.message.includes('CFF')) {
            throw new Error('导出为OTF格式时遇到CFF相关问题，请尝试其他格式');
        }
        if (error.message.includes('table')) {
            throw new Error('字体包含不受支持的表结构，无法导出');
        }
        
        throw new Error(`导出字体文件失败: ${error.message}`);
    }
}

/**
 * 获取字体信息
 * @param {Object} ttfObj - TTF对象
 * @returns {Object} 字体信息
 */
export function getFontInfo(ttfObj) {
    try {
        const info = {};
        
        // 获取字体名称
        if (ttfObj.name && ttfObj.name.fontFamily) {
            info.fontFamily = ttfObj.name.fontFamily;
        }
        
        // 获取字体样式
        if (ttfObj.name && ttfObj.name.fontSubfamily) {
            info.fontStyle = ttfObj.name.fontSubfamily;
        }
        
        // 获取版权信息
        if (ttfObj.name && ttfObj.name.copyright) {
            info.copyright = ttfObj.name.copyright;
        }
        
        // 获取版本信息
        if (ttfObj.name && ttfObj.name.version) {
            info.version = ttfObj.name.version;
        }
        
        // 获取字符数量
        if (ttfObj.glyf) {
            info.glyphCount = Object.keys(ttfObj.glyf).length;
        }
        
        return info;
    } catch (error) {
        console.warn('获取字体信息失败:', error);
        return {};
    }
}

/**
 * 验证字体对象是否有效
 * @param {Object} ttfObj - TTF对象
 * @returns {boolean}
 */
export function validateTTFObject(ttfObj) {
    if (!ttfObj) return false;
    
    // 检查必要的表是否存在
    const requiredTables = ['head', 'hhea', 'maxp', 'hmtx', 'cmap', 'loca', 'glyf'];
    for (const table of requiredTables) {
        if (!ttfObj[table]) {
            return false;
        }
    }
    
    return true;
}

/**
 * 转换字体格式（一步到位）
 * @param {Uint8Array} u8 - 源字体数据
 * @param {string} srcExt - 源格式
 * @param {string} dstExt - 目标格式
 * @returns {Uint8Array} 转换后的字体数据
 */
export function convertFont(u8, srcExt, dstExt) {
    // 如果源格式和目标格式相同，直接返回
    if (srcExt.toLowerCase() === dstExt.toLowerCase()) {
        return u8;
    }
    
    // 解析为TTF对象
    const ttfObj = parseToTTFObject(u8, srcExt);
    
    // 验证TTF对象
    if (!validateTTFObject(ttfObj)) {
        throw new Error('字体文件结构无效，无法进行转换');
    }
    
    // 导出为目标格式
    return exportFromTTFObject(ttfObj, dstExt);
}

/**
 * 支持的格式列表
 */
export const SUPPORTED_FORMATS = {
    input: ['ttf', 'otf', 'woff', 'eot'],
    output: ['ttf', 'otf', 'woff', 'eot']
};

/**
 * 格式转换矩阵
 */
export const CONVERSION_MATRIX = {
    'ttf': ['otf', 'woff', 'eot'],
    'otf': ['ttf', 'woff', 'eot'],
    'woff': ['ttf', 'otf', 'eot'],
    'eot': ['ttf', 'otf', 'woff']
};

/**
 * 检查转换是否支持
 * @param {string} srcExt - 源格式
 * @param {string} dstExt - 目标格式
 * @returns {boolean}
 */
export function isConversionSupported(srcExt, dstExt) {
    const src = srcExt.toLowerCase();
    const dst = dstExt.toLowerCase();
    
    if (src === dst) return true;
    
    return CONVERSION_MATRIX[src] && CONVERSION_MATRIX[src].includes(dst);
}

