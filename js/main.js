/**
 * 主程序文件
 * 整合所有功能并处理用户交互
 */

import { initConverter, convert, batchConvert, detectExt, isConversionSupported } from './convert.js';
import { toast, progress, fileList, cssGenerator } from './ui.js';
import { bufToU8, isValidFontFile, generateUniqueFilename } from './engines/utils.js';
import { mimeByExt } from './engines/utils.js';

// 全局状态
let isConverting = false;
let fileDataMap = new Map(); // 存储文件数据

/**
 * 初始化应用
 */
async function initApp() {
    try {
        // 初始化转换器
        await initConverter();
        
        // 绑定事件
        bindEvents();
        
        // 更新按钮状态
        updateButtonStates();
        
        toast.success('字体转换器已准备就绪');
        
    } catch (error) {
        console.error('应用初始化失败:', error);
        toast.error('应用初始化失败，请刷新页面重试');
    }
}

/**
 * 绑定事件处理
 */
function bindEvents() {
    // 文件选择
    const fileInput = document.getElementById('fileInput');
    const dropZone = document.getElementById('dropZone');
    
    fileInput.addEventListener('change', handleFileSelect);
    
    // 全局拖拽事件处理，防止浏览器默认下载行为
    document.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.stopPropagation();
        return false;
    });
    
    document.addEventListener('drop', (e) => {
        e.preventDefault();
        e.stopPropagation();
        return false;
    });
    
    // 防止页面其他元素的拖拽干扰
    document.addEventListener('dragenter', (e) => {
        e.preventDefault();
        e.stopPropagation();
    });
    
    // 拖拽事件 - 使用更直接的方式
    dropZone.addEventListener('click', () => fileInput.click());
    
    // 拖拽进入
    dropZone.addEventListener('dragenter', function(e) {
        e.preventDefault();
        e.stopPropagation();
        dropZone.classList.add('dragover');
        console.log('拖拽进入区域');
    }, false);
    
    // 拖拽悬停
    dropZone.addEventListener('dragover', function(e) {
        e.preventDefault();
        e.stopPropagation();
        dropZone.classList.add('dragover');
        console.log('拖拽悬停在区域');
        
        // 设置 dropEffect 来明确告诉浏览器我们想要复制文件
        e.dataTransfer.dropEffect = 'copy';
        
        return false;
    }, false);
    
    // 拖拽离开
    dropZone.addEventListener('dragleave', function(e) {
        e.preventDefault();
        e.stopPropagation();
        dropZone.classList.remove('dragover');
        console.log('拖拽离开区域');
    }, false);
    
    // 文件拖放
    dropZone.addEventListener('drop', function(e) {
        e.preventDefault();
        e.stopPropagation();
        dropZone.classList.remove('dragover');
        console.log('文件拖放到区域');
        
        const files = Array.from(e.dataTransfer.files);
        console.log('检测到文件数量:', files.length);
        
        if (files.length > 0) {
            // 立即读取文件内容，防止浏览器自动下载
            files.forEach(file => {
                const reader = new FileReader();
                reader.onload = function(e) {
                    console.log('文件读取成功:', file.name);
                    // 创建一个新的File对象，包含读取的数据
                    const newFile = new File([e.target.result], file.name, {
                        type: file.type,
                        lastModified: file.lastModified
                    });
                    addFiles([newFile]);
                };
                reader.onerror = function(e) {
                    console.error('文件读取失败:', file.name, e);
                    toast.error(`文件 "${file.name}" 读取失败`);
                };
                reader.readAsArrayBuffer(file);
            });
        } else {
            toast.error('没有检测到有效的文件');
        }
        
        return false;
    }, false);
    
    // 按钮事件
    document.getElementById('startConvert').addEventListener('click', startConversion);
    document.getElementById('downloadAll').addEventListener('click', downloadAllFiles);
    document.getElementById('clearList').addEventListener('click', clearFileList);
    
    // 格式选择
    document.getElementById('targetFormat').addEventListener('change', updateCSSPreview);
    
    // CSS 生成
    document.getElementById('generateCSS').addEventListener('click', generateCSS);
    document.getElementById('copyCSS').addEventListener('click', copyCSS);
    
    // 重试事件
    document.addEventListener('retryFile', handleRetryFile);
}

/**
 * 处理文件选择
 * @param {Event} event - 文件选择事件
 */
function handleFileSelect(event) {
    const files = Array.from(event.target.files);
    addFiles(files);
    event.target.value = ''; // 清空选择
}



/**
 * 添加文件到列表
 * @param {Array<File>} files - 文件列表
 */
function addFiles(files) {
    console.log('开始处理文件:', files.length, '个');
    
    const validFiles = files.filter(file => {
        console.log('检查文件:', file.name, '类型:', file.type, '大小:', file.size);
        
        if (!isValidFontFile(file)) {
            toast.error(`文件 "${file.name}" 不是有效的字体文件`);
            return false;
        }
        
        if (file.size > 50 * 1024 * 1024) { // 50MB 限制
            toast.error(`文件 "${file.name}" 过大，请选择小于 50MB 的文件`);
            return false;
        }
        
        return true;
    });
    
    console.log('有效文件数量:', validFiles.length);
    
    if (validFiles.length === 0) {
        toast.error('没有有效的字体文件');
        return;
    }
    
    // 处理文件
    validFiles.forEach(file => {
        const ext = detectExt(file.name);
        if (!ext) {
            toast.error(`无法识别文件 "${file.name}" 的格式`);
            return;
        }
        
        console.log('添加文件到列表:', file.name, '格式:', ext);
        
        // 读取文件数据
        const reader = new FileReader();
        reader.onload = (e) => {
            const fileId = fileList.addFile(file, ext);
            fileDataMap.set(fileId, {
                data: bufToU8(e.target.result),
                ext: ext
            });
            console.log('文件已添加到列表，ID:', fileId);
        };
        reader.onerror = (e) => {
            console.error('文件读取失败:', file.name, e);
            toast.error(`文件 "${file.name}" 读取失败`);
        };
        reader.readAsArrayBuffer(file);
    });
    
    updateButtonStates();
    updateCSSPreview();
}

/**
 * 开始转换
 */
async function startConversion() {
    if (isConverting) {
        return;
    }
    
    const files = Array.from(fileList.files.values());
    if (files.length === 0) {
        toast.error('请先添加字体文件');
        return;
    }
    
    const targetExt = document.getElementById('targetFormat').value;
    
    // 检查转换支持
    const unsupportedFiles = files.filter(file => {
        const fileData = fileDataMap.get(file.id);
        return !isConversionSupported(fileData.ext, targetExt);
    });
    
    if (unsupportedFiles.length > 0) {
        toast.error(`${unsupportedFiles.length} 个文件的转换不受支持`);
        return;
    }
    
    isConverting = true;
    updateButtonStates();
    
    try {
        progress.show();
        progress.reset();
        
        // 准备转换数据
        const convertData = files.map(file => {
            const fileData = fileDataMap.get(file.id);
            return {
                name: file.name,
                data: fileData.data,
                ext: fileData.ext
            };
        });
        
        // 执行批量转换
        const results = await batchConvert(convertData, targetExt, (current, total, fileName, status, error) => {
            progress.update(current, total);
            
            // 更新文件状态
            const file = files.find(f => f.name === fileName);
            if (file) {
                fileList.updateFileStatus(file.id, status, error);
            }
        });
        
        // 处理结果
        results.forEach((result, index) => {
            const file = files[index];
            if (result.success) {
                fileList.updateFileStatus(file.id, 'success', null, result.data);
            } else {
                fileList.updateFileStatus(file.id, 'error', result.error);
            }
        });
        
        // 显示完成消息
        const successCount = results.filter(r => r.success).length;
        const errorCount = results.length - successCount;
        
        if (successCount > 0) {
            toast.success(`转换完成！成功 ${successCount} 个，失败 ${errorCount} 个`);
        } else {
            toast.error('所有文件转换失败');
        }
        
        updateCSSPreview();
        
    } catch (error) {
        console.error('转换失败:', error);
        toast.error('转换过程中发生错误');
    } finally {
        isConverting = false;
        progress.hide();
        updateButtonStates();
    }
}

/**
 * 下载所有文件
 */
async function downloadAllFiles() {
    const successfulFiles = fileList.getSuccessfulFiles();
    if (successfulFiles.length === 0) {
        toast.error('没有可下载的文件');
        return;
    }
    
    try {
        // 使用 JSZip 打包
        const JSZip = window.JSZip;
        if (!JSZip) {
            toast.error('JSZip 库未加载，无法打包下载');
            return;
        }
        
        const zip = new JSZip();
        const targetExt = document.getElementById('targetFormat').value;
        const existingNames = new Set();
        
        successfulFiles.forEach(file => {
            const fileData = fileDataMap.get(file.id);
            if (fileData && file.data) {
                const newFilename = generateUniqueFilename(
                    file.name.replace(/\.[^/.]+$/, '') + '.' + targetExt,
                    existingNames
                );
                existingNames.add(newFilename);
                
                const mime = mimeByExt(targetExt);
                zip.file(newFilename, file.data, { type: 'uint8array' });
            }
        });
        
        // 生成并下载 ZIP 文件
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        const url = URL.createObjectURL(zipBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `fonts_${new Date().toISOString().slice(0, 10)}.zip`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        toast.success(`已下载 ${successfulFiles.length} 个字体文件`);
        
    } catch (error) {
        console.error('打包下载失败:', error);
        toast.error('打包下载失败');
    }
}

/**
 * 清空文件列表
 */
function clearFileList() {
    fileList.clear();
    fileDataMap.clear();
    updateButtonStates();
    updateCSSPreview();
    toast.info('文件列表已清空');
}

/**
 * 处理重试文件
 * @param {CustomEvent} event - 重试事件
 */
function handleRetryFile(event) {
    const { fileId } = event.detail;
    const file = fileList.files.get(fileId);
    const fileData = fileDataMap.get(fileId);
    
    if (!file || !fileData) {
        return;
    }
    
    const targetExt = document.getElementById('targetFormat').value;
    
    if (!isConversionSupported(fileData.ext, targetExt)) {
        toast.error('该转换组合不受支持');
        return;
    }
    
    // 执行单个文件转换
    fileList.updateFileStatus(fileId, 'processing');
    
    try {
        const convertedData = convert(fileData.data, fileData.ext, targetExt);
        fileList.updateFileStatus(fileId, 'success', null, convertedData);
        toast.success(`文件 "${file.name}" 转换成功`);
    } catch (error) {
        fileList.updateFileStatus(fileId, 'error', error.message);
        toast.error(`文件 "${file.name}" 转换失败: ${error.message}`);
    }
}

/**
 * 更新按钮状态
 */
function updateButtonStates() {
    const fileCount = fileList.getFileCount();
    const successfulCount = fileList.getSuccessfulFiles().length;
    
    document.getElementById('startConvert').disabled = isConverting || fileCount === 0;
    document.getElementById('downloadAll').disabled = successfulCount === 0;
    document.getElementById('clearList').disabled = fileCount === 0;
}

/**
 * 更新 CSS 预览
 */
function updateCSSPreview() {
    const targetExt = document.getElementById('targetFormat').value;
    const fontFamily = document.getElementById('fontFamily').value;
    
    if (fileList.getFileCount() === 0) {
        cssGenerator.setCSS('');
        return;
    }
    
    // 使用第一个文件作为示例
    const files = Array.from(fileList.files.values());
    const firstFile = files[0];
    
    const css = cssGenerator.generateCSS(fontFamily, targetExt, firstFile.name);
    cssGenerator.setCSS(css);
}

/**
 * 生成 CSS
 */
function generateCSS() {
    const targetExt = document.getElementById('targetFormat').value;
    const fontFamily = document.getElementById('fontFamily').value;
    const successfulFiles = fileList.getSuccessfulFiles();
    
    if (successfulFiles.length === 0) {
        toast.error('没有成功转换的文件');
        return;
    }
    
    if (successfulFiles.length === 1) {
        // 单个文件
        const css = cssGenerator.generateCSS(fontFamily, targetExt, successfulFiles[0].name);
        cssGenerator.setCSS(css);
    } else {
        // 多个文件，生成多格式回退
        const formats = [targetExt];
        const baseName = 'YourFont'; // 使用通用名称
        const css = cssGenerator.generateMultiFormatCSS(fontFamily, formats, baseName);
        cssGenerator.setCSS(css);
    }
    
    toast.success('CSS 代码已生成');
}

/**
 * 复制 CSS
 */
async function copyCSS() {
    const success = await cssGenerator.copyCSS();
    if (success) {
        toast.success('CSS 代码已复制到剪贴板');
    } else {
        toast.error('复制失败，请手动复制');
    }
}

// 立即初始化拖拽事件处理
(function() {
    // 立即绑定全局拖拽事件，防止浏览器默认下载
    document.addEventListener('dragover', function(e) {
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = 'none';
        return false;
    }, true);
    
    document.addEventListener('drop', function(e) {
        e.preventDefault();
        e.stopPropagation();
        return false;
    }, true);
    
    document.addEventListener('dragenter', function(e) {
        e.preventDefault();
        e.stopPropagation();
    }, true);
    
    // 额外的安全措施：监听所有可能的拖拽相关事件
    document.addEventListener('dragstart', function(e) {
        e.preventDefault();
        e.stopPropagation();
    }, true);
    
    document.addEventListener('dragend', function(e) {
        e.preventDefault();
        e.stopPropagation();
    }, true);
    
    // 防止任何可能的自动下载
    window.addEventListener('beforeunload', function(e) {
        // 如果页面即将卸载，确保清理任何可能的下载
        e.preventDefault();
        e.stopPropagation();
    });
})();

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', initApp);

