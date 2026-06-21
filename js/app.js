/**
 * 主应用逻辑
 */
(function() {
    // DOM 元素
    const inputArea = document.getElementById('inputArea');
    const inputDisplay = document.getElementById('inputDisplay');
    const inputHeader = document.getElementById('inputHeader');
    const inputAddressCol = document.getElementById('inputAddressCol');
    const inputByteCount = document.getElementById('inputByteCount');
    
    const outputDisplay = document.getElementById('outputDisplay');
    const outputHeader = document.getElementById('outputHeader');
    const outputAddressCol = document.getElementById('outputAddressCol');
    const outputByteCount = document.getElementById('outputByteCount');
    
    const bytesPerLineSelect = document.getElementById('bytesPerLine');
    const showAddressCheckbox = document.getElementById('showAddress');
    const historyList = document.getElementById('historyList');
    
    const btnConvert = document.getElementById('btnConvert');
    const btnSwap = document.getElementById('btnSwap');
    const btnClearAll = document.getElementById('btnClearAll');
    const btnClearInput = document.getElementById('btnClearInput');
    const btnClearOutput = document.getElementById('btnClearOutput');
    const btnCopyAll = document.getElementById('btnCopyAll');
    const btnPaste = document.getElementById('btnPaste');
    const btnClearHistory = document.getElementById('btnClearHistory');
    const btnExportHistory = document.getElementById('btnExportHistory');
    const fileInput = document.getElementById('fileInput');

    let bytesPerLine = 16;
    let showAddress = true;

    // 初始化
    init();

    function init() {
        // 绑定事件
        inputArea.addEventListener('input', handleInput);
        inputArea.addEventListener('scroll', syncScroll);
        bytesPerLineSelect.addEventListener('change', handleBytesPerLineChange);
        showAddressCheckbox.addEventListener('change', handleShowAddressChange);
        
        btnConvert.addEventListener('click', doConvert);
        btnSwap.addEventListener('click', swapContent);
        btnClearAll.addEventListener('click', clearAll);
        btnClearInput.addEventListener('click', clearInput);
        btnClearOutput.addEventListener('click', clearOutput);
        btnCopyAll.addEventListener('click', copyOutput);
        btnPaste.addEventListener('click', pasteFromClipboard);
        btnClearHistory.addEventListener('click', clearHistory);
        btnExportHistory.addEventListener('click', exportHistory);
        fileInput.addEventListener('change', handleFileImport);

        // 初始化显示
        updateHeaders();
        updateInputDisplay();
        renderHistory();
    }

    /**
     * 处理每行字节数变更
     */
    function handleBytesPerLineChange() {
        bytesPerLine = parseInt(bytesPerLineSelect.value);
        updateHeaders();
        updateInputDisplay();
        // 如果有输出也更新
        if (outputDisplay.textContent.trim()) {
            updateOutputDisplayFromText(document.getElementById('outputArea').value || '');
        }
    }

    function handleShowAddressChange() {
        showAddress = showAddressCheckbox.checked;
        const addrCols = document.querySelectorAll('.hex-address-col');
        const addrCells = document.querySelectorAll('.addr-cell');
        const editor = document.querySelector('.editor-textarea');
        
        if (showAddress) {
            addrCols.forEach(el => el.style.display = 'block');
            addrCells.forEach(el => el.style.display = 'block');
            if (editor) editor.style.left = '80px';
        } else {
            addrCols.forEach(el => el.style.display = 'none');
            addrCells.forEach(el => el.style.display = 'none');
            if (editor) editor.style.left = '0';
        }
    }

    /**
     * 更新列坐标头部
     */
    function updateHeaders() {
        let headerHtml = '<div class="addr-cell">偏移</div><div class="col-header">';
        for (let i = 0; i < bytesPerLine; i++) {
            headerHtml += `<span>${i.toString(16).toUpperCase().padStart(2, '0')}</span>`;
        }
        headerHtml += '</div>';
        
        inputHeader.innerHTML = headerHtml;
        outputHeader.innerHTML = headerHtml;
    }

    /**
     * 更新地址列
     */
    function updateAddressCol(element, totalBytes) {
        const lines = Math.ceil(totalBytes / bytesPerLine);
        let html = '';
        for (let i = 0; i < lines; i++) {
            const addr = i * bytesPerLine;
            html += `<div>${addr.toString(16).toUpperCase().padStart(4, '0')}</div>`;
        }
        if (lines === 0) {
            html = '<div>0000</div>';
        }
        element.innerHTML = html;
    }

    /**
     * 处理输入变化
     */
    function handleInput() {
        updateInputDisplay();
    }

    function syncScroll() {
        const inputBody = document.querySelector('#inputWrapper .hex-body');
        if (inputBody) {
            inputBody.scrollTop = inputArea.scrollTop;
        }
    }

    /**
     * 更新输入格式化显示
     */
    function updateInputDisplay() {
        const text = inputArea.value;
        const lines = text.split('\n');
        
        let totalBytes = 0;
        let allHtml = '';
        
        lines.forEach((line, lineIndex) => {
            const clean = line.replace(/[^0-9A-Fa-f]/g, '').toUpperCase();
            const byteCount = Math.floor(clean.length / 2);
            totalBytes += byteCount;
            
            if (byteCount > 0) {
                allHtml += formatHexBytes(clean, false, false);
            }
            
            if (lineIndex < lines.length - 1) {
                allHtml += '<br>';
            }
        });
        
        if (!allHtml) {
            allHtml = '<span style="color:#94a3b8">请输入16进制命令...</span>';
        }
        
        inputDisplay.innerHTML = allHtml;
        inputByteCount.textContent = `${totalBytes} 字节`;
        updateAddressCol(inputAddressCol, totalBytes);
    }

    /**
     * 格式化 HEX 字节 - 智能识别 CRC 和 7E
     */
    function formatHexBytes(hexStr, isOutput) {
        const clean = hexStr.replace(/[^0-9A-Fa-f]/g, '').toUpperCase();
        let html = '';
        let byteIndex = 0;
        
        // 构建字节类型标记数组
        const byteTypes = [];
        const totalBytes = Math.floor(clean.length / 2);
        
        // 初始化全部为普通字节
        for (let i = 0; i < totalBytes; i++) {
            byteTypes[i] = 'normal';
        }
        
        // 如果是输出模式，智能识别所有 7E 和其前两字节（CRC）
        if (isOutput) {
            for (let i = 0; i < totalBytes; i++) {
                const byte = clean.substr(i * 2, 2).toUpperCase();
                if (byte === '7E') {
                    byteTypes[i] = 'end';
                    // 标记前两个字节为 CRC（如果存在）
                    if (i - 1 >= 0) byteTypes[i - 1] = 'crc';
                    if (i - 2 >= 0) byteTypes[i - 2] = 'crc';
                }
            }
        }
        
        // 生成 HTML
        for (let i = 0; i < clean.length; i += 2) {
            const byte = clean.substr(i, 2);
            const pos = i / 2;
            let className = 'byte-token ';
            
            if (byteTypes[pos] === 'end') {
                className += 'end';
            } else if (byteTypes[pos] === 'crc') {
                className += 'crc';
            } else {
                className += (pos % 2 === 0) ? 'even' : 'odd';
            }
            
            html += `<span class="${className}">${byte}</span>`;
            byteIndex++;
            
            // 每 bytesPerLine 字节换行
            if (byteIndex % bytesPerLine === 0 && i + 2 < clean.length) {
                html += '<br>';
            }
        }
        
        return html;
    }

    /**
     * 执行转换
     */
    function doConvert() {
        const inputText = inputArea.value.trim();
        if (!inputText) {
            alert('请输入命令内容');
            return;
        }
        
        const lines = inputText.split('\n');
        const outputLines = [];
        
        lines.forEach(line => {
            const clean = line.trim();
            if (!clean) return;
            
            const cached = HistoryManager.findByInput(clean);
            if (cached) {
                outputLines.push(cached.output);
            } else {
                try {
                    const result = CRC16_X25.completeCommand(clean);
                    outputLines.push(result);
                    HistoryManager.add(clean, result);
                } catch (e) {
                    outputLines.push('[错误] ' + clean);
                }
            }
        });
        
        const outputText = outputLines.join('\n');
        updateOutputDisplayFromText(outputText);
        renderHistory();
    }

    /**
     * 从文本更新输出显示
     */
    function updateOutputDisplayFromText(text) {
        // 保存纯文本到隐藏元素
        if (!document.getElementById('outputArea')) {
            const hidden = document.createElement('textarea');
            hidden.id = 'outputArea';
            hidden.style.display = 'none';
            document.body.appendChild(hidden);
        }
        document.getElementById('outputArea').value = text;
        
        const lines = text.split('\n');
        let totalBytes = 0;
        let allHtml = '';
        
        lines.forEach((line, lineIndex) => {
            const clean = line.replace(/[^0-9A-Fa-f]/g, '').toUpperCase();
            const byteCount = Math.floor(clean.length / 2);
            totalBytes += byteCount;
            
            if (byteCount > 0) {
                allHtml += formatHexBytes(clean, true);
            }
            
            if (lineIndex < lines.length - 1) {
                allHtml += '<br><br>';
            }
        });
        
        if (!allHtml) {
            allHtml = '<span style="color:#94a3b8">转换结果将显示在这里...</span>';
        }
        
        outputDisplay.innerHTML = allHtml;
        outputByteCount.textContent = `${totalBytes} 字节`;
        updateAddressCol(outputAddressCol, totalBytes);
    }

    /**
     * 交换输入输出
     */
    function swapContent() {
        const outputText = document.getElementById('outputArea') ? document.getElementById('outputArea').value : '';
        const temp = inputArea.value;
        inputArea.value = outputText;
        updateOutputDisplayFromText(temp);
        updateInputDisplay();
    }

    /**
     * 清空所有
     */
    function clearAll() {
        if (confirm('确定要清空输入和输出的所有内容吗？')) {
            inputArea.value = '';
            updateInputDisplay();
            updateOutputDisplayFromText('');
        }
    }

    function clearInput() {
        inputArea.value = '';
        updateInputDisplay();
    }

    function clearOutput() {
        updateOutputDisplayFromText('');
    }

    /**
     * 复制输出全部
     */
    function copyOutput() {
        const outputText = document.getElementById('outputArea') ? document.getElementById('outputArea').value : '';
        if (!outputText) {
            alert('没有可复制的内容');
            return;
        }
        navigator.clipboard.writeText(outputText).then(() => {
            const original = btnCopyAll.textContent;
            btnCopyAll.textContent = '已复制 ✓';
            setTimeout(() => btnCopyAll.textContent = original, 1500);
        }).catch(() => {
            // 降级方案
            const textarea = document.createElement('textarea');
            textarea.value = outputText;
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand('copy');
            document.body.removeChild(textarea);
        });
    }

    /**
     * 从粘贴板粘贴
     */
    async function pasteFromClipboard() {
        try {
            const text = await navigator.clipboard.readText();
            if (text) {
                inputArea.value = text;
                updateInputDisplay();
            } else {
                alert('粘贴板为空');
            }
        } catch (e) {
            alert('无法读取粘贴板，请使用 Ctrl+V 手动粘贴\n' + e.message);
            inputArea.focus();
        }
    }

    /**
     * 导入 TXT 文件
     */
    function handleFileImport(e) {
        const file = e.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = function(event) {
            inputArea.value = event.target.result;
            updateInputDisplay();
        };
        reader.readAsText(file);
        fileInput.value = '';
    }

    /**
     * 渲染历史记录
     */
    function renderHistory() {
        const history = HistoryManager.getAll();
        
        if (history.length === 0) {
            historyList.innerHTML = '<div class="empty-history">暂无历史记录</div>';
            return;
        }
        
        let html = '';
        history.forEach((item, index) => {
            html += `
                <div class="history-item" data-index="${index}">
                    <div class="history-input">→ ${item.input}</div>
                    <div class="history-output">← ${item.output}</div>
                </div>
            `;
        });
        
        historyList.innerHTML = html;
        
        historyList.querySelectorAll('.history-item').forEach(el => {
            el.addEventListener('click', () => {
                const index = parseInt(el.dataset.index);
                const item = history[index];
                inputArea.value = item.input;
                updateInputDisplay();
                updateOutputDisplayFromText(item.output);
            });
        });
    }

    function clearHistory() {
        if (confirm('确定要清空所有历史记录吗？此操作不可撤销。')) {
            HistoryManager.clearAll();
            renderHistory();
        }
    }

    function exportHistory() {
        HistoryManager.exportToTxt();
    }

    // 点击显示区域聚焦输入框
    inputDisplay.addEventListener('click', () => {
        inputArea.focus();
    });
})();