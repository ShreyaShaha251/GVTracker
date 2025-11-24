sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/m/MessageToast",
  "sap/ui/comp/valuehelpdialog/ValueHelpDialog",
  "sap/m/ColumnListItem",
  "sap/m/Label",
  "sap/m/Column",
  "sap/m/Table",
  "sap/ui/model/Filter",
  "sap/ui/model/FilterOperator"
], function (Controller, MessageToast, ValueHelpDialog, ColumnListItem, Label, Column, Table, Filter, FilterOperator) {
  "use strict";

  return Controller.extend("gvtracker.gvtracker.controller.MallCustomerProfile", {

    onInit: function () {
      const oModel = this.getOwnerComponent().getModel();
      const oView = this.getView();
      oView.setModel(oModel);
    
    },

    onBackPress: function () {
     const oRouter = this.getOwnerComponent().getRouter();
  oRouter.navTo("View1");
    },

    onUserProfilePress: function () {
      var oRouter = this.getOwnerComponent().getRouter();
      oRouter.navTo("MallCustomerProfile");
    },

    
    onCountryCodeValueHelp: function (oEvent) {
      const oModel = this.getView().getModel();
      const oInput = oEvent.getSource();

      if (!this._oCountryCodeVHD) {
        this._oCountryCodeVHD = new ValueHelpDialog({
          title: "Select Country Code",
          key: "MobCont",
          descriptionKey: "Country",
          supportMultiselect: false,
          ok: (oEvt) => {
            const aTokens = oEvt.getParameter("tokens");
            if (aTokens.length) {
              oInput.setValue(aTokens[0].getKey());
              oInput.setTooltip(aTokens[0].getText());
            }
            this._oCountryCodeVHD.close();
          },
          cancel: () => this._oCountryCodeVHD.close()
        });

        this._oCountryCodeVHD.setModel(oModel);
        const oTable = this._oCountryCodeVHD.getTable();

        if (oTable.bindItems) {
          oTable.addColumn(new Column({ header: new Label({ text: "Country" }) }));
          oTable.addColumn(new Column({ header: new Label({ text: "Mobile Code" }) }));

          oTable.bindItems({
            path: "/MobCountryCodeSet",
            template: new ColumnListItem({
              cells: [
                new sap.m.Text({ text: "{Country}" }),
                new sap.m.Text({ text: "{MobCont}" })
              ]
            })
          });
        } else if (oTable.bindRows) {
          oTable.addColumn(new sap.ui.table.Column({
            label: new Label({ text: "Country" }),
            template: new sap.m.Text({ text: "{Country}" })
          }));
          oTable.addColumn(new sap.ui.table.Column({
            label: new Label({ text: "Mobile Code" }),
            template: new sap.m.Text({ text: "{MobCont}" })
          }));
          oTable.bindRows("/MobCountryCodeSet");
        }

        this._oCountryCodeVHD.update();
      }

      this._oCountryCodeVHD.open();
    },

    
    onAddCustomer: function () {
      const oView = this.getView();
      const oModel = oView.getModel();
      const oMallModel = this.getOwnerComponent().getModel("mallModel");

      const sMobileNo = oView.byId("idCustMobile").getValue();
      const sCountryCode = oView.byId("idCountryCode").getValue();
      const sTitle = oView.byId("idCustTitle").getSelectedKey();
      const sCustName = oView.byId("idCustName").getValue();
      const sCustEmail = oView.byId("idCustEmail").getValue();
      const sPlant = oMallModel.getProperty("/Plant"); 

      if (!sMobileNo || !sCustName || !sCountryCode || !sTitle) {
        MessageToast.show("Please fill all required fields");
        return;
      }

      const oPayload = {
        Plant: sPlant,
        MobileNo: sMobileNo,
        MobCont: sCountryCode,
        Title: sTitle,
        CustName: sCustName,
        CustEmail: sCustEmail
      };

      oModel.create("/CustMobileSet", oPayload, {
        success: function (oData) {
          MessageToast.show("Customer created successfully!");
          
        },
        error: function () {
          MessageToast.show("Error while creating customer");
        }
      });
    },


    onCancel: function () {
    const oRouter = this.getOwnerComponent().getRouter();
    oRouter.navTo("CustomerGiftIssuetoCustomerActivityCREATEScreen");  // Ensure exact route name
}


  });
});
