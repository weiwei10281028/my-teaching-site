// 簡化版 - 直接開啟 lab_hydrogen.html
const HydrogenLab = {
    open: function() {
        // 如果已經存在，直接顯示
        if (document.getElementById('hydrogen-lab-overlay')) {
            document.getElementById('hydrogen-lab-overlay').style.display = 'flex';
            return;
        }
        this.init();
    },

    close: function() {
        const overlay = document.getElementById('hydrogen-lab-overlay');
        if (overlay) {
            overlay.style.display = 'none';
        }
    },

    init: function() {
        // 創建覆蓋層
        const modal = document.createElement('div');
        modal.id = 'hydrogen-lab-overlay';
        modal.style.cssText = "position:fixed; top:0; left:0; width:100%; height:100%; background:#050505; z-index:99999; display:flex; flex-direction:column;";

        // 創建退出按鈕
        const exitBtn = document.createElement('button');
        exitBtn.className="lab-return";
        exitBtn.setAttribute("aria-label","返回實驗室選單");
        exitBtn.append(studioIcon("arrow-left"));
        exitBtn.onclick = () => this.close();
        modal.appendChild(exitBtn);

        // 監聽來自 iframe 的訊息（用於隱藏/顯示退出按鈕）
        window.addEventListener('message', function(e) {
            if (e.data === 'hide-lab-exit') exitBtn.style.display = 'none';
            if (e.data === 'show-lab-exit') exitBtn.style.display = 'flex';
        });

        // 創建 iframe 直接載入 lab_hydrogen.html
        const iframe = document.createElement('iframe');
        iframe.style.cssText = "width:100%; height:100%; border:none; background:#050505;";
        iframe.src = "lab_hydrogen.html";
        modal.appendChild(iframe);

        document.body.appendChild(modal);
    }
};

// 全域函數，方便調用
window.openHydrogenLab = function() {
    HydrogenLab.open();
};
