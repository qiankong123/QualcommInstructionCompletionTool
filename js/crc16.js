/**
 * CRC-16/X25 计算模块
 * 参数：宽度16, 多项式 0x1021, 初始值 0xFFFF, 输入反转, 输出反转, 异或输出 0xFFFF
 */
const CRC16_X25 = (function() {
    const TABLE = new Uint16Array(256);
    
    (function initTable() {
        const poly = 0x8408;
        for (let i = 0; i < 256; i++) {
            let crc = i;
            for (let j = 0; j < 8; j++) {
                if (crc & 1) {
                    crc = (crc >>> 1) ^ poly;
                } else {
                    crc = crc >>> 1;
                }
            }
            TABLE[i] = crc & 0xFFFF;
        }
    })();

    function compute(data) {
        let crc = 0xFFFF;
        for (let i = 0; i < data.length; i++) {
            const byte = data[i] & 0xFF;
            crc = TABLE[(crc ^ byte) & 0xFF] ^ (crc >>> 8);
            crc = crc & 0xFFFF;
        }
        crc = crc ^ 0xFFFF;
        return crc & 0xFFFF;
    }

    function hexToBytes(hexStr) {
        const clean = hexStr.replace(/[^0-9A-Fa-f]/g, '');
        const bytes = new Uint8Array(Math.floor(clean.length / 2));
        for (let i = 0; i < clean.length; i += 2) {
            bytes[i / 2] = parseInt(clean.substr(i, 2), 16);
        }
        return bytes;
    }

    function getCRCLittleEndian(hexStr) {
        const data = hexToBytes(hexStr);
        const crc = compute(data);
        const lowByte = (crc & 0x00FF);
        const highByte = (crc & 0xFF00) >> 8;
        return byteToHex(lowByte) + byteToHex(highByte);
    }

    function completeCommand(hexStr) {
        const clean = hexStr.replace(/[^0-9A-Fa-f]/g, '').toUpperCase();
        if (clean.length === 0) return '';
        const crc = getCRCLittleEndian(clean);
        return clean + crc + '7E';
    }

    function byteToHex(byte) {
        return byte.toString(16).toUpperCase().padStart(2, '0');
    }

    return {
        compute,
        hexToBytes,
        getCRCLittleEndian,
        completeCommand
    };
})();