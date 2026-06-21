/**
 * 本地历史记录管理
 */
const HistoryManager = (function() {
    const STORAGE_KEY = 'qcmd_crc_history';
    const MAX_HISTORY = 100;

    function getAll() {
        try {
            const data = localStorage.getItem(STORAGE_KEY);
            return data ? JSON.parse(data) : [];
        } catch (e) {
            console.warn('读取历史记录失败:', e);
            return [];
        }
    }

    function add(input, output) {
        const history = getAll();
        const cleanInput = input.replace(/[^0-9A-Fa-f]/g, '').toUpperCase();
        
        const existingIndex = history.findIndex(item => item.input === cleanInput);
        if (existingIndex !== -1) {
            history.splice(existingIndex, 1);
        }
        
        history.unshift({
            input: cleanInput,
            output: output,
            time: Date.now()
        });
        
        if (history.length > MAX_HISTORY) {
            history.length = MAX_HISTORY;
        }
        
        save(history);
    }

    function save(history) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
        } catch (e) {
            console.warn('保存历史记录失败:', e);
        }
    }

    /**
     * 导出历史记录为 TXT 文件
     */
    function exportToTxt() {
        const history = getAll();
        if (history.length === 0) {
            alert('暂无历史记录可导出');
            return;
        }
        
        let content = '高通命令CRC补全工具 - 历史记录导出\n';
        content += '导出时间: ' + new Date().toLocaleString() + '\n';
        content += '========================================\n\n';
        
        history.forEach((item, index) => {
            content += `[${index + 1}]\n`;
            content += `输入: ${item.input}\n`;
            content += `输出: ${item.output}\n`;
            content += `时间: ${new Date(item.time).toLocaleString()}\n`;
            content += '----------------------------------------\n';
        });
        
        downloadFile(content, 'cmdlog.txt', 'text/plain;charset=utf-8');
    }

    function downloadFile(content, filename, type) {
        const blob = new Blob([content], { type: type });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    function clearAll() {
        try {
            localStorage.removeItem(STORAGE_KEY);
            return true;
        } catch (e) {
            console.warn('清空历史记录失败:', e);
            return false;
        }
    }

    function findByInput(input) {
        const clean = input.replace(/[^0-9A-Fa-f]/g, '').toUpperCase();
        const history = getAll();
        return history.find(item => item.input.toUpperCase() === clean);
    }

    return {
        getAll,
        add,
        clearAll,
        findByInput,
        exportToTxt
    };
})();