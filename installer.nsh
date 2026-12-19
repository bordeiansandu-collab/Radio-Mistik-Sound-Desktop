!macro customFinishPage
 AutoCloseWindow true
!macroend

; electron-builder preserves missing shortcuts when KeepShortcuts is true.
; Use its shell context and canonical filenames for both installs and upgrades.
!macro rmsRepairShortcut link
  ${If} $keepShortcuts == "true"
  ${OrIfNot} ${FileExists} "${link}"
    ClearErrors
    CreateShortCut "${link}" "$appExe" "" "$appExe" 0 SW_SHOWNORMAL "" "${APP_DESCRIPTION}"
    ${If} ${Errors}
      DetailPrint "Shortcut creation failed: ${link}"
    ${Else}
      WinShell::SetLnkAUMI "${link}" "${APP_ID}"
    ${EndIf}
  ${EndIf}
!macroend

!macro customInstall
  SetOutPath "$INSTDIR"
  !insertmacro rmsRepairShortcut "$newStartMenuLink"
  ${IfNot} ${isNoDesktopShortcut}
    !insertmacro rmsRepairShortcut "$newDesktopLink"
  ${EndIf}
  System::Call 'shell32::SHChangeNotify(i 0x8000000, i 0, p 0, p 0)'
!macroend
