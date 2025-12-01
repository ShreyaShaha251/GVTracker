sap.ui.define([
    "sap/ui/model/json/JSONModel",
    "sap/ui/Device"
],
    function (JSONModel, Device) {
        "use strict";


        return {
            /**
             * Provides runtime information for the device the UI5 app is running on as a JSONModel.
             * @returns {sap.ui.model.json.JSONModel} The device model.
             */
            createDeviceModel: function () {
                var oModel = new JSONModel(Device);
                oModel.setDefaultBindingMode("OneWay");
                return oModel;
            },
            
            createGlobalMallModel: function () {
                var oCreate = this.clearFeilds();
                var oModel = new JSONModel({
                    MallName: "",
                    MallPlant: "",
                    UserId: "",
                    UserName: "",
                    Create: oCreate
                });
                return oModel;
            },

            clearFeilds: function () {
                return {
                    selectedCustType: "",
                    CustomerMobile: "",
                    Campaign: "",
                    TotalGiftValue: "",
                    Comments: "",
                    CseUserName: "",
                    EmployeeInfo: "",
                    OtpTimer:"",
                    Otp:""
                }
            },


            createGlobalBillModel: function () {
                return new JSONModel({
                    CustomerBills: [],
                    BillTotal: "",
                    RandomNo: [],
                    Mobile: ""
                });

            }

        };

    });