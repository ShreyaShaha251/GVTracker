sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageBox",
    "sap/ui/comp/valuehelpdialog/ValueHelpDialog",
    "sap/m/Table",
    "sap/m/Column",
    "sap/m/Text",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator"
], function (Controller, MessageBox, ValueHelpDialog, Table, Column, Text, Filter, FilterOperator) {
    "use strict";

    return Controller.extend("gvtracker.gvtracker.controller.View1", {

        onInit: function () {
            this.oModel = this.getOwnerComponent().getModel();
            this.getView().setModel(this.oModel);
            this._oVHD = null;
        },

        onModeChange: function () {
            var oView = this.getView();
            var bCreate = oView.byId("createRadio").getSelected();
            var bDisplay = oView.byId("displayRadio").getSelected();
            var oInput = oView.byId("inputGvrNo");

            if (bCreate) {
                oInput.setEnabled(false);
                oInput.setValue("");
            }

            if (bDisplay) {
                oInput.setEnabled(true);
            }
        },

        onExecutePress: function () {
            var oView = this.getView();
            var sGvrNo = oView.byId("inputGvrNo").getValue().trim();
            var bCreate = oView.byId("createRadio").getSelected();
            var bDisplay = oView.byId("displayRadio").getSelected();
            var oRouter = this.getOwnerComponent().getRouter();

            if (bCreate) {
                oRouter.navTo("CustomerGiftIssuetoCustomerActivityCREATEScreen");
                return;
            }

            if (bDisplay) {
                if (!sGvrNo) {
                    MessageBox.error("Please select a GVR Number before executing DISPLAY.");
                    return;
                }
                oRouter.navTo("GiftIssuetoCustomerActivityDISPLAYScreen", { gvrNo: sGvrNo });
            }
        },


        onGvrValueHelpRequest: function (oEvent) {
            const oModel = this.getView().getModel();
            const oInput = oEvent.getSource();

            if (!this._oGVRVHD) {
                this._oGVRVHD = new sap.ui.comp.valuehelpdialog.ValueHelpDialog({
                    title: "Select GVR",
                    key: "GvrNo",
                    supportMultiselect: false,
                    ok: (oEvt) => {
                        const aTokens = oEvt.getParameter("tokens");
                        if (aTokens.length) {
                            oInput.setValue(aTokens[0].getKey());
                            oInput.setTooltip(aTokens[0].getText());
                        }
                        this._oGVRVHD.close();
                    },
                    cancel: () => this._oGVRVHD.close()
                });

                this._oGVRVHD.setModel(oModel);

                const oTable = this._oGVRVHD.getTable();


                if (oTable.bindItems) {
                    oTable.addColumn(new sap.m.Column({ header: new sap.m.Label({ text: "GVR Code" }) }));


                    oTable.bindItems({
                        path: "/GVRHeaderSet",
                        filters: [
                            new Filter("GvrNo", FilterOperator.StartsWith, "1")
                        ],
                        template: new sap.m.ColumnListItem({
                            cells: [
                                new sap.m.Text({ text: "{GvrNo}" }),

                            ]
                        })
                    });
                }


                else if (oTable.bindRows) {
                    oTable.addColumn(new sap.ui.table.Column({
                        label: new sap.m.Label({ text: "GVR No" }),
                        template: new sap.m.Text({ text: "{GvrNo}" })
                    }));

                    oTable.bindRows({
                        path: "/GVRHeaderSet",
                        filters: [
                            new Filter("GvrNo", FilterOperator.StartsWith, "1")
                        ]
                    });
                }

                this._oGVRVHD.update();
            }

            this._oGVRVHD.open();
        }
        ,

        onUserProfilePress: function () {
            this.getOwnerComponent().getRouter().navTo("MallCustomerProfile");
        }
    });
});
