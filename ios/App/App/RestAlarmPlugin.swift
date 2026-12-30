import ActivityKit
import AlarmKit
import Capacitor
import SwiftUI

struct RestAlarmMetadata: AlarmMetadata {}

struct RestAlarmRequest: Decodable {
    let ringsAt: Date
    let title: String
}

@objc(RestAlarmPlugin)
class RestAlarmPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "RestAlarmPlugin"
    let jsName = "RestAlarm"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(#selector(set(_:)), returnType: .promise),
        CAPPluginMethod(#selector(clear(_:)), returnType: .promise)
    ]

    private static let onlyAlarmId = UUID(uuidString: "6C1B3C52-8E0F-4B7A-9D43-2F5A7E0C91D8")!
    private static let soundFile = "rest-alarm.wav"
    private static let tint = Color.orange

    @objc func set(_ call: CAPPluginCall) {
        Task {
            do {
                let decoder = JSValueDecoder(dateDecodingStrategy: .millisecondsSince1970)
                let request = try call.decode(RestAlarmRequest.self, decoder: decoder)

                guard try await AlarmManager.shared.requestAuthorization() == .authorized else {
                    call.resolve(["result": "refused"])
                    return
                }
                removeAlarm()

                if request.ringsAt > Date() {
                    try await schedule(request)
                }
                call.resolve(["result": "set"])
            } catch {
                call.reject(error.localizedDescription, nil, error)
            }
        }
    }

    @objc func clear(_ call: CAPPluginCall) {
        removeAlarm()
        call.resolve()
    }

    private func schedule(_ request: RestAlarmRequest) async throws {
        let alert = AlarmPresentation.Alert(title: LocalizedStringResource(stringLiteral: request.title))
        let attributes = AlarmAttributes<RestAlarmMetadata>(
            presentation: AlarmPresentation(alert: alert),
            tintColor: Self.tint
        )
        let configuration = AlarmManager.AlarmConfiguration<RestAlarmMetadata>.alarm(
            schedule: .fixed(request.ringsAt),
            attributes: attributes,
            sound: .named(Self.soundFile)
        )

        _ = try await AlarmManager.shared.schedule(id: Self.onlyAlarmId, configuration: configuration)
    }

    private func removeAlarm() {
        try? AlarmManager.shared.stop(id: Self.onlyAlarmId)
        try? AlarmManager.shared.cancel(id: Self.onlyAlarmId)
    }
}
