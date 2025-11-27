sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/json/JSONModel",
    "sap/m/MessageToast"
], (Controller, JSONModel, MessageToast) => {
    "use strict";

    return Controller.extend("naruto.icontaskbar.controller.View1", {
        
        onInit() {
            const oModel = new JSONModel();
            oModel.loadData("../model/data.json");

            oModel.attachRequestCompleted(() => {
                const data = oModel.getData();
                if (data.Week1) this._calculateTotals(data.Week1);
                if (data.Week2) this._calculateTotals(data.Week2);
                oModel.setData(data);
            });

            this.getView().setModel(oModel, "employeeModel");
        },

        _calculateTotals(aWeek) {
            const totals = new Array(aWeek[0].hours.length).fill(0);
            let grandTotal = 0;

            aWeek.forEach(emp => {
                const empTotal = this.totalHours(emp.hours);
                emp.Total = empTotal;
                grandTotal += empTotal;

                emp.hours.forEach((h, i) => totals[i] += h);
            });

            aWeek.push({
                ID: "",
                EmployeeName: "Total",
                PositionTitle: "",
                PAFNum: "",
                hours: totals,
                Total: grandTotal
            });
        },

        totalHours(aHours) {
            if (!Array.isArray(aHours)) return 0;
            return aHours.reduce((sum, v) => sum + v, 0);
        },

        onTabSelect(oEvent) {
            const sKey = oEvent.getParameter("key");
            MessageToast.show(`Selected Tab: ${sKey}`);
        },

        onDownload: async function (oEvent) {
            const oButton = oEvent.getSource();

            if (!window.html2canvas) {
                await $.getScript("https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js");
            }
            if (!window.jspdf) {
                await $.getScript("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js");
            }

            const { jsPDF } = window.jspdf;
            oButton.setVisible(false);
            await new Promise(resolve => setTimeout(resolve, 500));

            const oTabBar = this.byId("idIconTabBar");
            const sKey = oTabBar.getSelectedKey();

            let oTable;
            if (sKey === "Week1") oTable = this.byId("idTable1").getDomRef();
            else if (sKey === "Week2") oTable = this.byId("idTable2").getDomRef();

            const oFooter = this.byId("approvalsSection").getDomRef();

            const wrapper = document.createElement("div");
            wrapper.appendChild(oTable.cloneNode(true));
            wrapper.appendChild(oFooter.cloneNode(true));
            document.body.appendChild(wrapper);

            const canvas = await html2canvas(wrapper, { scale: 2, useCORS: true });
            const imgData = canvas.toDataURL("image/png");
            const pdf = new jsPDF("p", "mm", "a4");

            const imgWidth = 210;
            const pageHeight = 297;
            const imgHeight = canvas.height * imgWidth / canvas.width;
            let heightLeft = imgHeight;
            let position = 0;

            pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
            heightLeft -= pageHeight;

            while (heightLeft > 0) {
                position = heightLeft - imgHeight;
                pdf.addPage();
                pdf.addImage(imgData, "PNG", 0, position, imgWidth, imgHeight);
                heightLeft -= pageHeight;
            }

            pdf.save("EmployeeData.pdf");
            document.body.removeChild(wrapper);
            oButton.setVisible(true);
            MessageToast.show("Download complete!");
        }

    });
});
